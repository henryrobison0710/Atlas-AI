"use client";

import { useEffect, useState } from "react";

type Task = {
  name: string;
  dueDate: string;
  priority: string;
};

export default function TasksPage() {
  const [taskName, setTaskName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const savedTasks = localStorage.getItem("atlasTasks");

    if (savedTasks) {
      setTasks(JSON.parse(savedTasks));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "atlasTasks",
      JSON.stringify(tasks)
    );
  }, [tasks]);

  const addTask = () => {
    if (!taskName.trim()) return;

    const newTask: Task = {
      name: taskName,
      dueDate,
      priority,
    };

    setTasks([...tasks, newTask]);

    setTaskName("");
    setDueDate("");
    setPriority("Medium");
  };

  const deleteTask = (index: number) => {
    setTasks(
      tasks.filter((_, i) => i !== index)
    );
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white p-10">

      <h1 className="text-4xl font-bold mb-6">
        Task Manager
      </h1>

      <div className="bg-slate-900 p-6 rounded-xl mb-6">

        <h2 className="text-2xl font-bold mb-4">
          New Task
        </h2>

        <input
          type="text"
          placeholder="Task Name"
          value={taskName}
          onChange={(e) =>
            setTaskName(e.target.value)
          }
          className="w-full p-3 rounded text-black mb-4"
        />

        <input
          type="date"
          value={dueDate}
          onChange={(e) =>
            setDueDate(e.target.value)
          }
          className="w-full p-3 rounded text-black mb-4"
        />

        <select
          value={priority}
          onChange={(e) =>
            setPriority(e.target.value)
          }
          className="w-full p-3 rounded text-black mb-4"
        >
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>

        <button
          onClick={addTask}
          className="bg-blue-600 px-6 py-3 rounded-xl hover:bg-blue-500"
        >
          Add Task
        </button>

      </div>

      <div className="bg-slate-900 p-6 rounded-xl">

        <h2 className="text-2xl font-bold mb-4">
          Tasks
        </h2>

        {tasks.length === 0 ? (
          <p>No tasks yet.</p>
        ) : (
          <div className="space-y-3">

            {tasks.map((task, index) => (
              <div
                key={index}
                className="bg-slate-800 p-4 rounded-xl"
              >
                <h3 className="font-bold">
                  {task.name}
                </h3>

                <p>
                  📅 Due: {task.dueDate || "No Date"}
                </p>

                <p>
                  🚨 Priority: {task.priority}
                </p>

                <button
                  onClick={() =>
                    deleteTask(index)
                  }
                  className="mt-3 bg-red-600 px-3 py-2 rounded"
                >
                  Delete
                </button>
              </div>
            ))}

          </div>
        )}

      </div>

    </main>
  );
}