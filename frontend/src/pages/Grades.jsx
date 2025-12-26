import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Grades = () => {
  const [grades, setGrades] = useState([]);
  const [newGrade, setNewGrade] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchGrades();
  }, []);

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
      await axios.post(
        `${API}/grades`,
        { name: newGrade },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Grade created!');
      setNewGrade('');
      setOpen(false);
      fetchGrades();
    } catch (error) {
      toast.error('Failed to create grade');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API}/grades/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Grade deleted');
      fetchGrades();
    } catch (error) {
      toast.error('Failed to delete grade');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="grades-title">Grades</h1>
          <p className="text-muted-foreground mt-2">Manage school grades</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full" data-testid="add-grade-button">
              <Plus className="mr-2" size={20} />
              Add Grade
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Grade</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="grade-name">Grade Name</Label>
                <Input
                  id="grade-name"
                  placeholder="e.g., Grade 8"
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value)}
                  required
                  data-testid="grade-name-input"
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="submit-grade">
                {loading ? 'Creating...' : 'Create Grade'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {grades.map((grade) => (
          <Card key={grade.id} className="p-6" data-testid={`grade-card-${grade.id}`}>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-semibold text-primary">{grade.name}</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(grade.id)}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                data-testid={`delete-grade-${grade.id}`}
              >
                <Trash2 size={18} />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {grades.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No grades yet. Click "Add Grade" to get started.</p>
        </Card>
      )}
    </div>
  );
};

export default Grades;