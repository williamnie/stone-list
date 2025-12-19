import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { initDb } from "./lib/db";
import { useTodoStore } from "./lib/store";
import Sidebar from "./components/Sidebar";
import TodoList from "./components/TodoList";
import { useHotkeys } from "react-hotkeys-hook";

function App() {
  const { t } = useTranslation();
  const { addGroup, setActiveGroupId, groups, activeGroupId, todos, activeTodoId, setActiveTodoId, fetchGroups } = useTodoStore();

  useEffect(() => {
    initDb().then(() => {
      fetchGroups();
    });
  }, [fetchGroups]);

  // Disable default context menu
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  // Global shortcuts
  useHotkeys("meta+shift+n", (e) => {
    e.preventDefault();
    addGroup("New Group");
  });

  // Group switching shortcuts
  useHotkeys("meta+1", () => {
    if (groups.length > 0) setActiveGroupId(groups[0].id);
  });
  useHotkeys("meta+2", () => {
    if (groups.length > 1) setActiveGroupId(groups[1].id);
  });
  useHotkeys("meta+3", () => {
    if (groups.length > 2) setActiveGroupId(groups[2].id);
  });

  // Arrow key navigation for Todos
  useHotkeys("up", (e) => {
    e.preventDefault();
    if (!activeTodoId) return;
    const flatTodos = todos;
    const index = flatTodos.findIndex(t => t.id === activeTodoId);
    if (index > 0) setActiveTodoId(flatTodos[index - 1].id);
  }, { enableOnFormTags: true });

  useHotkeys("down", (e) => {
    e.preventDefault();
    if (!activeTodoId) {
      if (todos.length > 0) setActiveTodoId(todos[0].id);
      return;
    }
    const index = todos.findIndex(t => t.id === activeTodoId);
    if (index < todos.length - 1) setActiveTodoId(todos[index + 1].id);
  }, { enableOnFormTags: true });


  return (
    <div className="flex w-full h-screen overflow-hidden text-sm bg-white select-none">
      {/* Sidebar - Groups */}
      <Sidebar />

      {/* Main List - Todo Tree */}
      <main className="flex-1 flex flex-col min-w-[400px]">
        {activeGroupId ? (
          <TodoList />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            {t('app.selectGroup')}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
