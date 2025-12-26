import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const PERIODS = [
  { period: 1, time: '8:00 - 9:00' },
  { period: 2, time: '9:00 - 10:00' },
  { period: 3, time: '10:00 - 11:00' },
  { period: 4, time: '12:00 - 13:00' },
  { period: 5, time: '13:00 - 14:00' },
  { period: 6, time: '14:00 - 15:00' },
];

const Timetable = () => {
  const [view, setView] = useState('class');
  const [selectedId, setSelectedId] = useState('');
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [entries, setEntries] = useState([]);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    class_id: '',
    subject_id: '',
    teacher_id: '',
    day: '',
    period: '',
    time_slot: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [classesRes, teachersRes, subjectsRes, entriesRes] = await Promise.all([
        axios.get(`${API}/classes`, { headers }),
        axios.get(`${API}/teachers`, { headers }),
        axios.get(`${API}/subjects`, { headers }),
        axios.get(`${API}/timetable`, { headers }),
      ]);

      setClasses(classesRes.data);
      setTeachers(teachersRes.data);
      setSubjects(subjectsRes.data);
      setEntries(entriesRes.data);

      if (classesRes.data.length > 0) {
        setSelectedId(classesRes.data[0].id);
      }
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem('token');

    try {
      await axios.post(`${API}/timetable`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Entry added!');
      setFormData({
        class_id: '',
        subject_id: '',
        teacher_id: '',
        day: '',
        period: '',
        time_slot: '',
      });
      setAddDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add entry');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API}/timetable/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Entry deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete entry');
    }
  };

  const handleClearTimetable = async () => {
    if (!window.confirm('Are you sure you want to clear the entire timetable?')) return;
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API}/timetable`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Timetable cleared');
      fetchData();
    } catch (error) {
      toast.error('Failed to clear timetable');
    }
  };

  const getFilteredEntries = () => {
    if (view === 'class') {
      return entries.filter((e) => e.class_id === selectedId);
    } else {
      return entries.filter((e) => e.teacher_id === selectedId);
    }
  };

  const getEntry = (day, period) => {
    const filtered = getFilteredEntries();
    return filtered.find((e) => e.day === day && e.period === period);
  };

  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || 'N/A';
  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || 'N/A';
  const getClassName = (id) => classes.find((c) => c.id === id)?.name || 'N/A';
  const getSubjectColor = (id) => {
    const subject = subjects.find((s) => s.id === id);
    const colors = {
      blue: 'bg-blue-100 text-blue-800 border-blue-300',
      green: 'bg-green-100 text-green-800 border-green-300',
      yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      orange: 'bg-orange-100 text-orange-800 border-orange-300',
      red: 'bg-red-100 text-red-800 border-red-300',
      purple: 'bg-purple-100 text-purple-800 border-purple-300',
      pink: 'bg-pink-100 text-pink-800 border-pink-300',
    };
    return colors[subject?.color] || colors.blue;
  };

  const checkConflict = (entry) => {
    const conflicts = entries.filter(
      (e) =>
        e.id !== entry.id &&
        e.day === entry.day &&
        e.period === entry.period &&
        (e.teacher_id === entry.teacher_id || e.class_id === entry.class_id)
    );
    return conflicts.length > 0;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="timetable-title">Timetable</h1>
          <p className="text-muted-foreground mt-2">Manage and view timetables</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => setAddDialogOpen(true)}
            className="rounded-full"
            data-testid="add-entry-button"
          >
            <Plus className="mr-2" size={20} />
            Add Entry
          </Button>
          <Button
            onClick={handleClearTimetable}
            variant="destructive"
            className="rounded-full"
            data-testid="clear-timetable-button"
          >
            <Trash2 className="mr-2" size={20} />
            Clear All
          </Button>
          <Link to="/print">
            <Button variant="outline" className="rounded-full" data-testid="print-button">
              Print View
            </Button>
          </Link>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Label>View By</Label>
            <Select value={view} onValueChange={setView}>
              <SelectTrigger className="mt-1" data-testid="view-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="class">Class</SelectItem>
                <SelectItem value="teacher">Teacher</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <Label>Select {view === 'class' ? 'Class' : 'Teacher'}</Label>
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger className="mt-1" data-testid="select-entity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {view === 'class'
                  ? classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))
                  : teachers.map((teacher) => (
                      <SelectItem key={teacher.id} value={teacher.id}>
                        {teacher.name}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedId && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-border">
              <thead>
                <tr>
                  <th className="border border-border bg-primary text-primary-foreground p-3 text-center font-semibold">
                    Time
                  </th>
                  {DAYS.map((day) => (
                    <th
                      key={day}
                      className="border border-border bg-primary text-primary-foreground p-3 text-center font-semibold"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map(({ period, time }) => {
                  if (period === 6) {
                    return (
                      <tr key={period}>
                        <td className="border border-border bg-muted p-3 font-medium text-sm">{time}</td>
                        {DAYS.map((day, idx) => {
                          if (day === 'Friday') {
                            return (
                              <td key={day} className="border border-border bg-muted/50 p-3 text-center text-sm">
                                <span className="text-muted-foreground">School Ends</span>
                              </td>
                            );
                          }
                          const entry = getEntry(day, period);
                          const hasConflict = entry && checkConflict(entry);
                          return (
                            <td
                              key={day}
                              className="border border-border p-2"
                              data-testid={`cell-${day}-${period}`}
                            >
                              {entry ? (
                                <div
                                  className={`p-3 rounded-md border-2 relative ${
                                    getSubjectColor(entry.subject_id)
                                  } ${hasConflict ? 'ring-2 ring-destructive' : ''}`}
                                >
                                  {hasConflict && (
                                    <AlertCircle className="absolute top-1 right-1 text-destructive" size={16} />
                                  )}
                                  <p className="font-semibold text-sm">{getSubjectName(entry.subject_id)}</p>
                                  <p className="text-xs mt-1">
                                    {view === 'class' ? getTeacherName(entry.teacher_id) : getClassName(entry.class_id)}
                                  </p>
                                  <button
                                    onClick={() => handleDeleteEntry(entry.id)}
                                    className="absolute bottom-1 right-1 text-xs hover:underline opacity-70 hover:opacity-100"
                                    data-testid={`delete-entry-${entry.id}`}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              ) : null}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  }

                  return (
                    <tr key={period}>
                      <td className="border border-border bg-muted p-3 font-medium text-sm">{time}</td>
                      {DAYS.map((day) => {
                        const entry = getEntry(day, period);
                        const hasConflict = entry && checkConflict(entry);
                        return (
                          <td
                            key={day}
                            className="border border-border p-2"
                            data-testid={`cell-${day}-${period}`}
                          >
                            {entry ? (
                              <div
                                className={`p-3 rounded-md border-2 relative ${
                                  getSubjectColor(entry.subject_id)
                                } ${hasConflict ? 'ring-2 ring-destructive' : ''}`}
                              >
                                {hasConflict && (
                                  <AlertCircle className="absolute top-1 right-1 text-destructive" size={16} />
                                )}
                                <p className="font-semibold text-sm">{getSubjectName(entry.subject_id)}</p>
                                <p className="text-xs mt-1">
                                  {view === 'class' ? getTeacherName(entry.teacher_id) : getClassName(entry.class_id)}
                                </p>
                                <button
                                  onClick={() => handleDeleteEntry(entry.id)}
                                  className="absolute bottom-1 right-1 text-xs hover:underline opacity-70 hover:opacity-100"
                                  data-testid={`delete-entry-${entry.id}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!selectedId && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No {view === 'class' ? 'classes' : 'teachers'} available. Please create some first.</p>
          </div>
        )}
      </Card>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Timetable Entry</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddEntry} className="space-y-4">
            <div>
              <Label>Class</Label>
              <Select
                value={formData.class_id}
                onValueChange={(value) => setFormData({ ...formData, class_id: value })}
                required
              >
                <SelectTrigger className="mt-1" data-testid="entry-class-select">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Subject</Label>
              <Select
                value={formData.subject_id}
                onValueChange={(value) => setFormData({ ...formData, subject_id: value })}
                required
              >
                <SelectTrigger className="mt-1" data-testid="entry-subject-select">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Teacher</Label>
              <Select
                value={formData.teacher_id}
                onValueChange={(value) => setFormData({ ...formData, teacher_id: value })}
                required
              >
                <SelectTrigger className="mt-1" data-testid="entry-teacher-select">
                  <SelectValue placeholder="Select teacher" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Day</Label>
              <Select
                value={formData.day}
                onValueChange={(value) => setFormData({ ...formData, day: value })}
                required
              >
                <SelectTrigger className="mt-1" data-testid="entry-day-select">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map((day) => (
                    <SelectItem key={day} value={day}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Period</Label>
              <Select
                value={formData.period.toString()}
                onValueChange={(value) => {
                  const period = parseInt(value);
                  const timeSlot = PERIODS.find((p) => p.period === period)?.time || '';
                  setFormData({ ...formData, period: value, time_slot: timeSlot });
                }}
                required
              >
                <SelectTrigger className="mt-1" data-testid="entry-period-select">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {PERIODS.map(({ period, time }) => (
                    <SelectItem key={period} value={period.toString()}>
                      Period {period} ({time})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" disabled={loading} className="w-full rounded-full" data-testid="submit-entry">
              {loading ? 'Adding...' : 'Add Entry'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Timetable;