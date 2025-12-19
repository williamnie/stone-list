import { create } from "zustand";
import { getDb } from "./db";

export interface Group {
    id: string;
    name: string;
    order: number;
    created_at: number;
}

export interface Todo {
    id: string;
    group_id: string;
    parent_id: string | null;
    order: number;
    title: string;
    completed: boolean;
    note: string;
    created_at: number;
    updated_at: number;
}

interface TodoState {
    groups: Group[];
    todos: Todo[];
    activeGroupId: string | null;
    activeTodoId: string | null;

    // Actions
    fetchGroups: () => Promise<void>;
    fetchTodos: (groupId: string) => Promise<void>;
    setActiveGroupId: (id: string) => void;
    setActiveTodoId: (id: string | null) => void;

    addGroup: (name: string) => Promise<void>;
    updateGroup: (id: string, name: string) => Promise<void>;
    deleteGroup: (id: string) => Promise<void>;

    addTodo: (groupId: string, parentId: string | null, title: string) => Promise<void>;
    updateTodo: (id: string, updates: Partial<Todo>) => Promise<void>;
    toggleTodo: (id: string) => Promise<void>;
    deleteTodo: (id: string) => Promise<void>;
    indentTodo: (id: string, direction: 'in' | 'out') => Promise<void>;
    reorderTodos: (todos: Todo[]) => Promise<void>;
}

export const useTodoStore = create<TodoState>((set, get) => ({
    groups: [],
    todos: [],
    activeGroupId: null,
    activeTodoId: null,

    setActiveGroupId: (id) => {
        set({ activeGroupId: id });
        get().fetchTodos(id);
    },

    setActiveTodoId: (id) => set({ activeTodoId: id }),

    fetchGroups: async () => {
        const db = await getDb();
        const groups = await db.select<Group[]>("SELECT * FROM groups ORDER BY \"order\" ASC");
        set({ groups });
        if (groups.length > 0 && !get().activeGroupId) {
            get().setActiveGroupId(groups[0].id);
        }
    },

    fetchTodos: async (groupId) => {
        const db = await getDb();

        // DEBUG: Inspect all todos to see what 'completed' looks like in the DB
        const allTodos = await db.select<any[]>("SELECT id, title, completed FROM todos");
        console.log("DEBUG: All todos raw:", allTodos);

        let todos: Todo[];
        if (groupId === "__completed__") {
            console.log("Fetching completed todos...");
            // Try a very broad query first to see if ANYTHING comes back
            todos = await db.select<Todo[]>(
                "SELECT * FROM todos WHERE completed IS NOT 0 AND completed IS NOT '0' AND completed IS NOT NULL ORDER BY updated_at DESC"
            );
            console.log("Fetched completed todos (broad query):", todos);
        } else {
            todos = await db.select<Todo[]>(
                "SELECT * FROM todos WHERE group_id = ? ORDER BY \"order\" ASC",
                [groupId]
            );
        }
        // SQLite might return 0/1 for booleans
        const normalizedTodos = todos.map(t => ({
            ...t,
            completed: !!t.completed,
            parent_id: t.parent_id || null
        }));
        set({ todos: normalizedTodos });
    },

    addGroup: async (name) => {
        try {
            const db = await getDb();
            const id = window.crypto?.randomUUID?.() || Math.random().toString(36).substring(2);
            const order = get().groups.length;
            const now = Date.now();
            console.log("Adding group:", { id, name, order, now });
            await db.execute(
                "INSERT INTO groups (id, name, \"order\", created_at) VALUES (?, ?, ?, ?)",
                [id, name, order, now]
            );
            await get().fetchGroups();
        } catch (error) {
            console.error("Failed to add group:", error);
        }
    },

    updateGroup: async (id, name) => {
        const db = await getDb();
        await db.execute("UPDATE groups SET name = ? WHERE id = ?", [name, id]);
        await get().fetchGroups();
    },

    deleteGroup: async (id) => {
        const db = await getDb();
        // Manually cascade delete todos first to avoid foreign key constraints issues
        // or just to be safe if ON DELETE CASCADE is missing/disabled
        await db.execute("DELETE FROM todos WHERE group_id = ?", [id]);
        await db.execute("DELETE FROM groups WHERE id = ?", [id]);
        await get().fetchGroups();
        if (get().activeGroupId === id) {
            set({ activeGroupId: get().groups[0]?.id || null });
        }
    },

    addTodo: async (groupId, parentId, title) => {
        const db = await getDb();
        const id = crypto.randomUUID();
        const now = Date.now();
        const order = get().todos.filter(t => t.parent_id === parentId).length;
        await db.execute(
            "INSERT INTO todos (id, group_id, parent_id, \"order\", title, completed, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [id, groupId, parentId, order, title, 0, '', now, now]
        );
        await get().fetchTodos(groupId);
        set({ activeTodoId: id });
    },

    updateTodo: async (id, updates) => {
        try {
            const db = await getDb();
            const current = get().todos.find(t => t.id === id);
            if (!current) return;

            const merged = { ...current, ...updates, updated_at: Date.now() };
            // Ensure boolean conversion for completed if inside updates, though typical usage is separate.
            // But strict typing in updates handles partial<Todo>.

            // Log update size if note is being updated
            if (updates.note) {
                console.log(`Updating note for todo ${id}, length: ${updates.note.length}`);
            }

            const fields = Object.keys(updates).map(k => `"${k}" = ?`).join(", ") + ", updated_at = ?";
            const values = [...Object.values(updates), merged.updated_at, id];

            await db.execute(`UPDATE todos SET ${fields} WHERE id = ?`, values);
            await get().fetchTodos(current.group_id);
        } catch (error) {
            console.error("Failed to update todo:", error);
            // Re-throw or notify user? For now log is essential.
        }
    },

    toggleTodo: async (id) => {
        const todo = get().todos.find(t => t.id === id);
        if (!todo) return;
        await get().updateTodo(id, { completed: !todo.completed });
    },

    deleteTodo: async (id) => {
        const db = await getDb();
        const todo = get().todos.find(t => t.id === id);
        if (!todo) return;

        // Also delete children recursively (simplified here by relying on design or manual)
        // Actually SQLite trigger or manual delete.
        await db.execute("DELETE FROM todos WHERE id = ? OR parent_id = ?", [id, id]);
        await get().fetchTodos(todo.group_id);
        if (get().activeTodoId === id) set({ activeTodoId: null });
    },

    indentTodo: async (id, direction) => {
        const todos = get().todos;
        const index = todos.findIndex(t => t.id === id);
        if (index === -1) return;

        const todo = todos[index];
        if (direction === 'in') {
            // Find previous sibling to become parent
            const prevSibling = todos.slice(0, index).reverse().find(t => t.parent_id === todo.parent_id);
            if (prevSibling) {
                await get().updateTodo(id, { parent_id: prevSibling.id });
            }
        } else {
            // Move to parent's parent
            if (todo.parent_id) {
                const parent = todos.find(t => t.id === todo.parent_id);
                await get().updateTodo(id, { parent_id: parent?.parent_id || null });
            }
        }
    },

    reorderTodos: async (newTodos) => {
        const db = await getDb();
        // Simplified: update orders in DB for each
        for (let i = 0; i < newTodos.length; i++) {
            await db.execute("UPDATE todos SET \"order\" = ? WHERE id = ?", [i, newTodos[i].id]);
        }
        set({ todos: newTodos });
    }
}));
