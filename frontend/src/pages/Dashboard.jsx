import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar, Users, BookOpen, UserCircle, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState({
    grades: 0,
    classes: 0,
    subjects: 0,
    teachers: 0,
    timetableEntries: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [grades, classes, subjects, teachers, timetable] = await Promise.all([
        axios.get(`${API}/grades`, { headers }),
        axios.get(`${API}/classes`, { headers }),
        axios.get(`${API}/subjects`, { headers }),
        axios.get(`${API}/teachers`, { headers }),
        axios.get(`${API}/timetable`, { headers }),
      ]);

      setStats({
        grades: grades.data.length,
        classes: classes.data.length,
        subjects: subjects.data.length,
        teachers: teachers.data.length,
        timetableEntries: timetable.data.length,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const statCards = [
    { label: 'Grades', value: stats.grades, icon: GraduationCap, color: 'bg-blue-100 text-blue-800', link: '/grades' },
    { label: 'Classes', value: stats.classes, icon: Users, color: 'bg-green-100 text-green-800', link: '/classes' },
    { label: 'Subjects', value: stats.subjects, icon: BookOpen, color: 'bg-yellow-100 text-yellow-800', link: '/subjects' },
    { label: 'Teachers', value: stats.teachers, icon: UserCircle, color: 'bg-orange-100 text-orange-800', link: '/teachers' },
    { label: 'Timetable Entries', value: stats.timetableEntries, icon: Calendar, color: 'bg-purple-100 text-purple-800', link: '/timetable' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Welcome to Naledi High School Scheduler</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} to={stat.link}>
              <Card className="p-6 hover:shadow-lg transition-all duration-300 cursor-pointer" data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                    <p className="text-4xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <div className={`p-4 rounded-full ${stat.color}`}>
                    <Icon size={32} />
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link to="/grades">
              <Button className="w-full rounded-full justify-start" variant="outline" data-testid="quick-action-grades">
                <GraduationCap className="mr-2" size={20} />
                Manage Grades
              </Button>
            </Link>
            <Link to="/teachers">
              <Button className="w-full rounded-full justify-start" variant="outline" data-testid="quick-action-teachers">
                <UserCircle className="mr-2" size={20} />
                Manage Teachers
              </Button>
            </Link>
            <Link to="/timetable">
              <Button className="w-full rounded-full justify-start" data-testid="quick-action-timetable">
                <Calendar className="mr-2" size={20} />
                View Timetable
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-primary/10 to-secondary/10">
          <h2 className="text-2xl font-semibold mb-4">School Schedule</h2>
          <div className="space-y-2 text-sm">
            <p><strong>Monday - Thursday:</strong> 7:45 AM - 3:00 PM</p>
            <p><strong>Friday:</strong> 7:45 AM - 2:00 PM</p>
            <hr className="my-3 border-border" />
            <p><strong>7:45 - 8:00:</strong> Administration</p>
            <p><strong>8:00 - 11:00:</strong> Periods 1-3 (1 hour each)</p>
            <p><strong>11:00 - 11:45:</strong> Lunch Break</p>
            <p><strong>11:45 - 12:00:</strong> Administration</p>
            <p><strong>12:00 - 3:00:</strong> Periods 4-6 (Mon-Thu)</p>
            <p><strong>12:00 - 2:00:</strong> Periods 4-5 (Fri)</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;