import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Printer } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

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

const PrintTimetable = () => {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [entries, setEntries] = useState([]);
  const [grades, setGrades] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [classesRes, teachersRes, subjectsRes, entriesRes, gradesRes] = await Promise.all([
        axios.get(`${API}/classes`, { headers }),
        axios.get(`${API}/teachers`, { headers }),
        axios.get(`${API}/subjects`, { headers }),
        axios.get(`${API}/timetable`, { headers }),
        axios.get(`${API}/grades`, { headers }),
      ]);

      setClasses(classesRes.data);
      setTeachers(teachersRes.data);
      setSubjects(subjectsRes.data);
      setEntries(entriesRes.data);
      setGrades(gradesRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  };

  const getEntry = (classId, day, period) => {
    return entries.find((e) => e.class_id === classId && e.day === day && e.period === period);
  };

  const getSubjectName = (id) => subjects.find((s) => s.id === id)?.name || 'N/A';
  const getTeacherName = (id) => teachers.find((t) => t.id === id)?.name || 'N/A';
  const getGradeName = (gradeId) => grades.find((g) => g.id === gradeId)?.name || '';

  const handlePrint = () => {
    window.print();
  };

  const groupedClasses = {};
  classes.forEach((cls) => {
    const gradeName = getGradeName(cls.grade_id);
    if (!groupedClasses[gradeName]) {
      groupedClasses[gradeName] = [];
    }
    groupedClasses[gradeName].push(cls);
  });

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center no-print">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight" data-testid="print-title">Print Timetables</h1>
          <p className="text-muted-foreground mt-2">Print-friendly view of all timetables</p>
        </div>
        <Button onClick={handlePrint} className="rounded-full" data-testid="print-action-button">
          <Printer className="mr-2" size={20} />
          Print All
        </Button>
      </div>

      {Object.keys(groupedClasses).map((gradeName) => (
        <div key={gradeName} className="space-y-4">
          <h2 className="text-3xl font-bold text-primary mt-8">{gradeName}</h2>
          {groupedClasses[gradeName].map((cls) => (
            <Card key={cls.id} className="p-6 print-page-break" data-testid={`print-class-${cls.id}`}>
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-2xl font-bold">{cls.name} - Timetable</h3>
                  <div className="text-sm text-muted-foreground">
                    <p>Naledi High School</p>
                    <p>School Year 2025</p>
                  </div>
                </div>
                <hr className="border-border" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-2 border-black">
                  <thead>
                    <tr>
                      <th className="border-2 border-black bg-gray-200 p-2 text-center font-bold text-sm">
                        Time
                      </th>
                      {DAYS.map((day) => (
                        <th key={day} className="border-2 border-black bg-gray-200 p-2 text-center font-bold text-sm">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                        7:45 - 8:00
                      </td>
                      {DAYS.map((day) => (
                        <td key={day} className="border-2 border-black p-2 text-center text-xs bg-gray-50">
                          Administration
                        </td>
                      ))}
                    </tr>
                    {PERIODS.map(({ period, time }) => {
                      if (period === 6) {
                        return (
                          <tr key={period}>
                            <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                              {time}
                            </td>
                            {DAYS.map((day) => {
                              if (day === 'Friday') {
                                return (
                                  <td
                                    key={day}
                                    className="border-2 border-black p-2 text-center text-xs bg-gray-50"
                                  >
                                    School Ends
                                  </td>
                                );
                              }
                              const entry = getEntry(cls.id, day, period);
                              return (
                                <td key={day} className="border-2 border-black p-2 text-xs">
                                  {entry ? (
                                    <div>
                                      <p className="font-bold">{getSubjectName(entry.subject_id)}</p>
                                      <p className="text-xs">{getTeacherName(entry.teacher_id)}</p>
                                    </div>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      }

                      if (period === 4) {
                        return (
                          <>
                            <tr key="lunch">
                              <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                                11:00 - 11:45
                              </td>
                              {DAYS.map((day) => (
                                <td
                                  key={day}
                                  className="border-2 border-black p-2 text-center text-xs bg-yellow-50 font-medium"
                                >
                                  Lunch Break
                                </td>
                              ))}
                            </tr>
                            <tr key="admin">
                              <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                                11:45 - 12:00
                              </td>
                              {DAYS.map((day) => (
                                <td key={day} className="border-2 border-black p-2 text-center text-xs bg-gray-50">
                                  Administration
                                </td>
                              ))}
                            </tr>
                            <tr key={period}>
                              <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                                {time}
                              </td>
                              {DAYS.map((day) => {
                                const entry = getEntry(cls.id, day, period);
                                return (
                                  <td key={day} className="border-2 border-black p-2 text-xs">
                                    {entry ? (
                                      <div>
                                        <p className="font-bold">{getSubjectName(entry.subject_id)}</p>
                                        <p className="text-xs">{getTeacherName(entry.teacher_id)}</p>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          </>
                        );
                      }

                      return (
                        <tr key={period}>
                          <td className="border-2 border-black p-2 text-center text-xs bg-gray-100 font-medium">
                            {time}
                          </td>
                          {DAYS.map((day) => {
                            const entry = getEntry(cls.id, day, period);
                            return (
                              <td key={day} className="border-2 border-black p-2 text-xs">
                                {entry ? (
                                  <div>
                                    <p className="font-bold">{getSubjectName(entry.subject_id)}</p>
                                    <p className="text-xs">{getTeacherName(entry.teacher_id)}</p>
                                  </div>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 text-xs text-muted-foreground">
                <p>Generated on {new Date().toLocaleDateString()}</p>
              </div>
            </Card>
          ))}
        </div>
      ))}

      {classes.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No timetables available. Create classes and add entries first.</p>
        </Card>
      )}
    </div>
  );
};

export default PrintTimetable;