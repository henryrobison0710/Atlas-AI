
"use client";

import { useEffect, useState } from "react";

type Course = {
  id: number;
  name: string;
  credits: number;
  grade: string;
};

const gradePoints: Record<string, number> = {
  "A": 4.0,
  "A-": 3.7,
  "B+": 3.3,
  "B": 3.0,
  "B-": 2.7,
  "C+": 2.3,
  "C": 2.0,
  "C-": 1.7,
  "D+": 1.3,
  "D": 1.0,
  "D-": 0.7,
  "F": 0.0,
};

const emptyCourse = (): Course => ({
  id: Date.now() + Math.random(),
  name: "",
  credits: 3,
  grade: "A",
});

export default function AcademicPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("atlasGPACourses");

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setCourses(parsed);
        }
      } catch {
        console.error("Could not load saved GPA courses.");
      }
    }

    setLoaded(true);
  }, []);

  function saveCourses(updated: Course[]) {
    setCourses(updated);
    localStorage.setItem("atlasGPACourses", JSON.stringify(updated));
  }

  const totalCredits = courses.reduce(
    (total, course) => total + (Number(course.credits) || 0),
    0
  );

  const totalGradePoints = courses.reduce(
    (total, course) =>
      total +
      (gradePoints[course.grade] ?? 0) *
        (Number(course.credits) || 0),
    0
  );

  const gpa =
    totalCredits > 0 ? totalGradePoints / totalCredits : 0;

  function updateCourse(
    id: number,
    field: keyof Course,
    value: string | number
  ) {
    const updated = courses.map((course) =>
      course.id === id ? { ...course, [field]: value } : course
    );

    saveCourses(updated);
  }

  function addCourse() {
    saveCourses([...courses, emptyCourse()]);
  }

  function removeCourse(id: number) {
    saveCourses(courses.filter((course) => course.id !== id));
  }

  function clearCourses() {
    if (window.confirm("Are you sure you want to remove all courses?")) {
      saveCourses([]);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-cyan-400">
          Atlas Academic Center
        </p>

        <h1 className="text-4xl font-semibold tracking-tight">
          GPA Calculator
        </h1>

        <p className="max-w-2xl text-gray-400">
          Track your grades, calculate your GPA, and understand
          your academic progress.
        </p>
      </header>

      {/* GPA Overview */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.06] p-6">
          <p className="text-sm text-gray-400">Current GPA</p>
          <p className="mt-3 text-4xl font-bold text-cyan-300">
            {loaded ? gpa.toFixed(2) : "--"}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Based on courses entered
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm text-gray-400">Total Credits</p>
          <p className="mt-3 text-4xl font-bold">
            {totalCredits}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Credits entered
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm text-gray-400">Courses</p>
          <p className="mt-3 text-4xl font-bold">
            {courses.length}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Courses tracked
          </p>
        </div>
      </section>

      {/* Course Manager */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Your Courses</h2>
            <p className="mt-1 text-sm text-gray-400">
              Enter your course information and grades.
            </p>
          </div>

          <button
            onClick={addCourse}
            className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            + Add Course
          </button>
        </div>

        {courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center">
            <div className="text-4xl">🎓</div>
            <h3 className="mt-4 font-semibold">
              No courses added yet
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              Add your first course to start calculating your GPA.
            </p>
            <button
              onClick={addCourse}
              className="mt-5 rounded-xl border border-cyan-400/30 px-5 py-2 text-sm text-cyan-300 hover:bg-cyan-400/10"
            >
              Add Your First Course
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((course, index) => (
              <div
                key={course.id}
                className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 md:grid-cols-[1fr_120px_140px_auto] md:items-end"
              >
                <div>
                  <label className="mb-2 block text-xs text-gray-400">
                    Course Name
                  </label>
                  <input
                    value={course.name}
                    onChange={(e) =>
                      updateCourse(course.id, "name", e.target.value)
                    }
                    placeholder={`Course ${index + 1}`}
                    className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm outline-none focus:border-cyan-400/50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-400">
                    Credits
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.5"
                    value={course.credits}
                    onChange={(e) =>
                      updateCourse(
                        course.id,
                        "credits",
                        Math.max(0, Math.min(30, Number(e.target.value)))
                      )
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm outline-none focus:border-cyan-400/50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-gray-400">
                    Letter Grade
                  </label>
                  <select
                    value={course.grade}
                    onChange={(e) =>
                      updateCourse(course.id, "grade", e.target.value)
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm outline-none focus:border-cyan-400/50"
                  >
                    {Object.entries(gradePoints).map(([grade, points]) => (
                      <option key={grade} value={grade}>
                        {grade} ({points.toFixed(1)})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => removeCourse(course.id)}
                  aria-label={`Remove course ${index + 1}`}
                  className="rounded-xl border border-red-400/20 px-4 py-3 text-sm text-red-300 hover:bg-red-400/10"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* GPA Calculation */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
        <h2 className="text-xl font-semibold">GPA Breakdown</h2>

        <div className="mt-5 space-y-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="flex items-center justify-between border-b border-white/10 pb-3 text-sm"
            >
              <span className="text-gray-300">
                {course.name || "Unnamed Course"}
              </span>
              <span className="text-gray-400">
                {(gradePoints[course.grade] ?? 0).toFixed(1)} ×{" "}
                {course.credits} credits
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <span className="font-medium">Calculated GPA</span>
          <span className="text-3xl font-bold text-cyan-300">
            {gpa.toFixed(2)}
          </span>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          GPA = Total Quality Points ÷ Total Credits.
          This calculator uses a standard 4.0 grading scale.
          Confirm your institution's grading policy for official results.
        </p>
      </section>

      {courses.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={clearCourses}
            className="text-sm text-red-300 hover:text-red-200"
          >
            Clear All Courses
          </button>
        </div>
      )}
    </div>
  );
}
