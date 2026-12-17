"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  ListTodo,
} from "lucide-react";
import toast from "react-hot-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import api from "@/lib/axios";

const statusLabel = (status) =>
  ({
    todo: "To do",
    pending: "To do",
    doing: "Doing",
    progress: "Doing",
    completed: "Completed",
    on_hold: "On hold",
  })[status] || status;
const dateLabel = (value) =>
  value
    ? new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(value))
    : "No date";

export default function ProjectDetails() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([
      api.get("/projects"),
      api.get("/tasks", { params: { project: id } }),
    ])
      .then(([projectResponse, taskResponse]) => {
        if (!active) return;
        const foundProject = (projectResponse.data.projects || []).find(
          (item) => String(item._id) === String(id),
        );
        if (!foundProject) throw new Error("Project not found");
        setProject(foundProject);
        setTasks(
          (taskResponse.data.tasks || []).filter((task) => !task.archivedAt),
        );
      })
      .catch((error) => {
        if (active)
          toast.error(
            error.response?.data?.message || "Project could not be loaded",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const topLevelTasks = useMemo(
    () => tasks.filter((task) => !task.parentTask),
    [tasks],
  );
  const completed = topLevelTasks.filter(
    (task) => task.status === "completed",
  ).length;
  const progress = topLevelTasks.length
    ? Math.round((completed / topLevelTasks.length) * 100)
    : 0;

  return (
    <ProtectedRoute>
      <main className="min-h-[100dvh] bg-slate-50 px-4 py-6 text-slate-950 dark:bg-slate-950 dark:text-slate-100 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <button
            onClick={() => router.push("/dashboard")}
            className="mb-6 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={17} />
            Back to workspace
          </button>
          {loading ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ) : !project ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <FolderKanban className="mx-auto mb-3 text-slate-400" />
              <h1 className="text-xl font-semibold">Project not found</h1>
              <p className="mt-2 text-sm text-slate-500">
                It may have been deleted or you no longer have access.
              </p>
            </section>
          ) : (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium text-indigo-600">
                      <FolderKanban size={17} />
                      Project
                    </p>
                    <h1 className="text-2xl font-bold sm:text-3xl">
                      {project.title}
                    </h1>
                    {project.description && (
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {project.description}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {project.priority === "none"
                      ? "No priority"
                      : `${project.priority} priority`}
                  </span>
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Tasks
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {topLevelTasks.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Completed
                    </p>
                    <p className="mt-1 text-2xl font-bold">{completed}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Due date
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      <CalendarDays size={15} />
                      {dateLabel(project.dueDate)}
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-500">
                    <span>Project progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </section>
              <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <ListTodo size={19} className="text-indigo-600" />
                  <div>
                    <h2 className="font-semibold">Tasks in {project.title}</h2>
                    <p className="text-xs text-slate-500">
                      Expand a task to view its subtasks. Open any item to
                      manage it.
                    </p>
                  </div>
                </div>
                {tasks.length ? (
                  <ProjectTaskTable
                    tasks={tasks}
                    project={project}
                    onOpen={(task) =>
                      router.push(`/dashboard?task=${task._id}`)
                    }
                  />
                ) : (
                  <div className="p-12 text-center">
                    <ListTodo className="mx-auto mb-3 text-slate-400" />
                    <p className="font-medium">No tasks in this project yet</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Create a task and assign it to {project.title}.
                    </p>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}

function ProjectTaskTable({ tasks, project, onOpen }) {
  const [expanded, setExpanded] = useState(() => new Set());
  const childrenByParent = useMemo(
    () =>
      tasks.reduce((groups, task) => {
        const parentId = task.parentTask?._id || task.parentTask;
        if (parentId) (groups[String(parentId)] ||= []).push(task);
        return groups;
      }, {}),
    [tasks],
  );
  const rootTasks = useMemo(
    () => tasks.filter((task) => !task.parentTask),
    [tasks],
  );
  const toggle = (taskId) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(String(taskId))) next.delete(String(taskId));
      else next.add(String(taskId));
      return next;
    });
  const renderRow = (task, depth = 0) => {
    const children = childrenByParent[String(task._id)] || [];
    const isOpen = expanded.has(String(task._id));
    return (
      <Fragment key={task._id}>
        <tr className="border-t border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
          <td className="px-5 py-3.5">
            <div
              className="flex items-center gap-2"
              style={{ paddingLeft: `${depth * 24}px` }}
            >
              {children.length ? (
                <button
                  onClick={() => toggle(task._id)}
                  aria-label={`${isOpen ? "Hide" : "Show"} subtasks for ${task.title}`}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {isOpen ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
              ) : (
                <span className="w-5" />
              )}
              <button
                onClick={() => onOpen(task)}
                className="min-w-0 truncate text-left font-semibold hover:text-indigo-600"
              >
                {task.title}
              </button>
              {depth > 0 && (
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300">
                  Subtask
                </span>
              )}
            </div>
          </td>
          <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
            {project.title}
          </td>
          <td className="px-5 py-3.5">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2
                size={15}
                className={
                  task.status === "completed"
                    ? "text-emerald-500"
                    : "text-slate-400"
                }
              />
              {statusLabel(task.status)}
            </span>
          </td>
          <td className="px-5 py-3.5 capitalize">
            {task.priority === "none" ? "No priority" : task.priority}
          </td>
          <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 dark:text-slate-300">
            {dateLabel(task.dueDate)}
          </td>
          <td className="px-5 py-3.5 text-right">
            <button
              onClick={() => onOpen(task)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
            >
              Open & manage
            </button>
          </td>
        </tr>
        {isOpen && children.map((child) => renderRow(child, depth + 1))}
      </Fragment>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
          <tr>
            <th className="px-5 py-3.5">Task name</th>
            <th className="px-5 py-3.5">Project</th>
            <th className="px-5 py-3.5">Status</th>
            <th className="px-5 py-3.5">Priority</th>
            <th className="px-5 py-3.5">Due date</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>{rootTasks.map((task) => renderRow(task))}</tbody>
      </table>
    </div>
  );
}
