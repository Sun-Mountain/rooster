"use client";

import { useEffect, useState } from "react";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  pronouns: string | null;
}

const StudentsPage = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fetch students data from an API or database
    const fetchStudents = async () => {
      try {
        const response = await fetch("/api/admin/students", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });
        const data = await response.json();
        setStudents(data);
      } catch (error) {
        console.error("Error fetching students:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStudents();
  }, []);

  return (
    <div className="students-page">
      <h1>Students</h1>
      {isLoading ? (
        <p>Loading...</p>
      ) : (
        <>
          <div className="student-count">
            {students.length} total students
          </div>
          <div id="student-list-container">
            <ul id="students-list">
              <li className="student-list-header">
                <div>
                  <strong>Name</strong>
                </div>
              </li>
              {students.map((student: Student) => (
                <li key={student.id} className="student-list-item">
                  {student.firstName} {student.lastName}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentsPage;