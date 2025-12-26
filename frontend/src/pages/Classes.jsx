import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Classes = () => {
  const [classes, setClasses] = useState([]);
  const [grades, setGrades] = useState([]);
  const [formData, setFormData] = useState({ name: '', grade_id: '' });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClasses();
    fetchGrades();
  }, []);

  const fetchClasses = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/classes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses(response.data);
    } catch (error) {
      toast.error('Failed to fetch classes');
    }
  };

  const fetchGrades = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/grades`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGrades(response.data);
    } catch (error) {
      toast.error('Failed to fetch grades');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${API}/classes`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Class created!');
      setFormData({ name: '', grade_id: '' });
      setOpen(false);
      fetchClasses();
    } catch (error) {
      toast.error('Failed to create class');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API}/classes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Class deleted');
      fetchClasses();
    } catch (error) {
      toast.error('Failed to delete class');
    }
  };

  const getGradeName = (gradeId) => {
    const grade = grades.find(g => g.id === gradeId);
    return grade ? grade.name : 'Unknown';
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="classes-title">Classes</h1>
          <p className="text-muted-foreground mt-2">Manage school classes</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="add-class-button">
              <Plus className="mr-2" size={20} />
              Add Class
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Class</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="class-name">Class Name</Label>
                <Input
                  id="class-name"
                  placeholder="e.g., 8A"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="class-name-input"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="grade-select">Grade</Label>
                <Select
                  value={formData.grade_id}
                  onValueChange={(value) => setFormData({ ...formData, grade_id: value })}
                  required
                >
                  <SelectTrigger className="mt-1" data-testid="grade-select">
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades.map((grade) => (
                      <SelectItem key={grade.id} value={grade.id}>
                        {grade.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="submit-class">
                {loading ? 'Creating...' : 'Create Class'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((cls) => (
          <Card key={cls.id} className="p-6" data-testid={`class-card-${cls.id}`}>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-semibold text-primary">{cls.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{getGradeName(cls.grade_id)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(cls.id)}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                data-testid={`delete-class-${cls.id}`}
              >
                <Trash2 size={18} />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {classes.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No classes yet. Click "Add Class" to get started.</p>
        </Card>
      )}
    </div>
  );
};

export default Classes;