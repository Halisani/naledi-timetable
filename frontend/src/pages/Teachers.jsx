import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, Edit } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Teachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [formData, setFormData] = useState({ name: '', email: '', subjects: [] });
  const [open, setOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTeachers();
    fetchSubjects();
  }, []);

  const fetchTeachers = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/teachers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTeachers(response.data);
    } catch (error) {
      toast.error('Failed to fetch teachers');
    }
  };

  const fetchSubjects = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/subjects`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSubjects(response.data);
    } catch (error) {
      toast.error('Failed to fetch subjects');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem('token');

    try {
      if (editMode) {
        await axios.put(`${API}/teachers/${editId}`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Teacher updated!');
      } else {
        await axios.post(`${API}/teachers`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Teacher created!');
      }
      setFormData({ name: '', email: '', subjects: [] });
      setOpen(false);
      setEditMode(false);
      setEditId(null);
      fetchTeachers();
    } catch (error) {
      toast.error('Failed to save teacher');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (teacher) => {
    setFormData({ name: teacher.name, email: teacher.email, subjects: teacher.subjects });
    setEditId(teacher.id);
    setEditMode(true);
    setOpen(true);
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API}/teachers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Teacher deleted');
      fetchTeachers();
    } catch (error) {
      toast.error('Failed to delete teacher');
    }
  };

  const toggleSubject = (subjectId) => {
    setFormData((prev) => ({
      ...prev,
      subjects: prev.subjects.includes(subjectId)
        ? prev.subjects.filter((id) => id !== subjectId)
        : [...prev.subjects, subjectId],
    }));
  };

  const getSubjectNames = (subjectIds) => {
    return subjectIds
      .map((id) => subjects.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="teachers-title">Teachers</h1>
          <p className="text-muted-foreground mt-2">Manage school teachers</p>
        </div>
        <Dialog open={open} onOpenChange={(val) => {
          setOpen(val);
          if (!val) {
            setEditMode(false);
            setEditId(null);
            setFormData({ name: '', email: '', subjects: [] });
          }
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="add-teacher-button">
              <Plus className="mr-2" size={20} />
              Add Teacher
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editMode ? 'Edit Teacher' : 'Create New Teacher'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="teacher-name">Name</Label>
                <Input
                  id="teacher-name"
                  placeholder="e.g., John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="teacher-name-input"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="teacher-email">Email</Label>
                <Input
                  id="teacher-email"
                  type="email"
                  placeholder="john@naledi.co.za"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  data-testid="teacher-email-input"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Subjects</Label>
                <div className="space-y-2 mt-2">
                  {subjects.map((subject) => (
                    <div key={subject.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`subject-${subject.id}`}
                        checked={formData.subjects.includes(subject.id)}
                        onCheckedChange={() => toggleSubject(subject.id)}
                        data-testid={`checkbox-subject-${subject.id}`}
                      />
                      <label htmlFor={`subject-${subject.id}`} className="text-sm cursor-pointer">
                        {subject.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="submit-teacher">
                {loading ? 'Saving...' : editMode ? 'Update Teacher' : 'Create Teacher'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teachers.map((teacher) => (
          <Card key={teacher.id} className="p-6" data-testid={`teacher-card-${teacher.id}`}>
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold text-primary">{teacher.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{teacher.email}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(teacher)}
                    data-testid={`edit-teacher-${teacher.id}`}
                  >
                    <Edit size={16} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(teacher.id)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    data-testid={`delete-teacher-${teacher.id}`}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
              {teacher.subjects.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium mb-1">Subjects:</p>
                  <p className="text-sm">{getSubjectNames(teacher.subjects)}</p>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {teachers.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No teachers yet. Click "Add Teacher" to get started.</p>
        </Card>
      )}
    </div>
  );
};

export default Teachers;