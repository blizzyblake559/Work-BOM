#!/usr/bin/env node

import { loadTodos, saveTodos, generateId } from './storage.js';

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
  strikethrough: '\x1b[9m',
};

function colorize(text, ...colors) {
  return colors.join('') + text + COLORS.reset;
}

function printHelp() {
  console.log(`
${colorize('Todo CLI', COLORS.bright, COLORS.cyan)} - A simple command-line todo list tool

${colorize('Usage:', COLORS.bright)}
  todo <command> [arguments]

${colorize('Commands:', COLORS.bright)}
  ${colorize('add', COLORS.green)} <task>       Add a new todo item
  ${colorize('list', COLORS.green)} [all]       List todos (use 'all' to include completed)
  ${colorize('done', COLORS.green)} <id>        Mark a todo as completed
  ${colorize('undone', COLORS.green)} <id>      Mark a todo as not completed
  ${colorize('remove', COLORS.green)} <id>      Remove a todo item
  ${colorize('clear', COLORS.green)}            Remove all completed todos
  ${colorize('clear-all', COLORS.green)}        Remove all todos
  ${colorize('edit', COLORS.green)} <id> <text> Edit a todo's text
  ${colorize('help', COLORS.green)}             Show this help message

${colorize('Examples:', COLORS.bright)}
  todo add "Buy groceries"
  todo list
  todo done abc12
  todo remove abc12
`);
}

function listTodos(showAll = false) {
  const todos = loadTodos();

  if (todos.length === 0) {
    console.log(colorize('\nNo todos yet! Add one with: todo add "Your task"', COLORS.dim));
    return;
  }

  const pending = todos.filter(t => !t.completed);
  const completed = todos.filter(t => t.completed);

  console.log(`\n${colorize('Todo List', COLORS.bright, COLORS.cyan)}`);
  console.log(colorize('─'.repeat(40), COLORS.dim));

  if (pending.length > 0) {
    console.log(colorize('\nPending:', COLORS.yellow));
    pending.forEach(todo => {
      const id = colorize(`[${todo.id}]`, COLORS.dim);
      console.log(`  ${colorize('○', COLORS.yellow)} ${id} ${todo.text}`);
    });
  }

  if (showAll && completed.length > 0) {
    console.log(colorize('\nCompleted:', COLORS.green));
    completed.forEach(todo => {
      const id = colorize(`[${todo.id}]`, COLORS.dim);
      const text = colorize(todo.text, COLORS.dim, COLORS.strikethrough);
      console.log(`  ${colorize('✓', COLORS.green)} ${id} ${text}`);
    });
  }

  console.log(colorize('\n─'.repeat(40), COLORS.dim));
  console.log(colorize(`${pending.length} pending`, COLORS.yellow) +
              colorize(` | ${completed.length} completed`, COLORS.green));
  console.log();
}

function addTodo(text) {
  if (!text || text.trim() === '') {
    console.log(colorize('Error: Please provide a task description', COLORS.red));
    return;
  }

  const todos = loadTodos();
  const newTodo = {
    id: generateId(),
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };

  todos.push(newTodo);
  saveTodos(todos);

  console.log(colorize(`\n✓ Added: "${newTodo.text}"`, COLORS.green));
  console.log(colorize(`  ID: ${newTodo.id}`, COLORS.dim));
  console.log();
}

function markDone(id) {
  if (!id) {
    console.log(colorize('Error: Please provide a todo ID', COLORS.red));
    return;
  }

  const todos = loadTodos();
  const todo = todos.find(t => t.id === id);

  if (!todo) {
    console.log(colorize(`Error: Todo with ID "${id}" not found`, COLORS.red));
    return;
  }

  todo.completed = true;
  todo.completedAt = new Date().toISOString();
  saveTodos(todos);

  console.log(colorize(`\n✓ Completed: "${todo.text}"`, COLORS.green));
  console.log();
}

function markUndone(id) {
  if (!id) {
    console.log(colorize('Error: Please provide a todo ID', COLORS.red));
    return;
  }

  const todos = loadTodos();
  const todo = todos.find(t => t.id === id);

  if (!todo) {
    console.log(colorize(`Error: Todo with ID "${id}" not found`, COLORS.red));
    return;
  }

  todo.completed = false;
  delete todo.completedAt;
  saveTodos(todos);

  console.log(colorize(`\n○ Marked as pending: "${todo.text}"`, COLORS.yellow));
  console.log();
}

function removeTodo(id) {
  if (!id) {
    console.log(colorize('Error: Please provide a todo ID', COLORS.red));
    return;
  }

  const todos = loadTodos();
  const index = todos.findIndex(t => t.id === id);

  if (index === -1) {
    console.log(colorize(`Error: Todo with ID "${id}" not found`, COLORS.red));
    return;
  }

  const [removed] = todos.splice(index, 1);
  saveTodos(todos);

  console.log(colorize(`\n✗ Removed: "${removed.text}"`, COLORS.red));
  console.log();
}

function clearCompleted() {
  const todos = loadTodos();
  const remaining = todos.filter(t => !t.completed);
  const removedCount = todos.length - remaining.length;

  if (removedCount === 0) {
    console.log(colorize('\nNo completed todos to clear', COLORS.dim));
    return;
  }

  saveTodos(remaining);
  console.log(colorize(`\n✓ Cleared ${removedCount} completed todo(s)`, COLORS.green));
  console.log();
}

function clearAll() {
  const todos = loadTodos();
  const count = todos.length;

  if (count === 0) {
    console.log(colorize('\nNo todos to clear', COLORS.dim));
    return;
  }

  saveTodos([]);
  console.log(colorize(`\n✓ Cleared all ${count} todo(s)`, COLORS.green));
  console.log();
}

function editTodo(id, newText) {
  if (!id) {
    console.log(colorize('Error: Please provide a todo ID', COLORS.red));
    return;
  }

  if (!newText || newText.trim() === '') {
    console.log(colorize('Error: Please provide new text for the todo', COLORS.red));
    return;
  }

  const todos = loadTodos();
  const todo = todos.find(t => t.id === id);

  if (!todo) {
    console.log(colorize(`Error: Todo with ID "${id}" not found`, COLORS.red));
    return;
  }

  const oldText = todo.text;
  todo.text = newText.trim();
  todo.updatedAt = new Date().toISOString();
  saveTodos(todos);

  console.log(colorize(`\n✓ Updated todo:`, COLORS.green));
  console.log(colorize(`  Old: "${oldText}"`, COLORS.dim));
  console.log(`  New: "${todo.text}"`);
  console.log();
}

// Main CLI logic
const args = process.argv.slice(2);
const command = args[0]?.toLowerCase();

switch (command) {
  case 'add':
    addTodo(args.slice(1).join(' '));
    break;

  case 'list':
  case 'ls':
    listTodos(args[1]?.toLowerCase() === 'all');
    break;

  case 'done':
  case 'complete':
    markDone(args[1]);
    break;

  case 'undone':
  case 'undo':
    markUndone(args[1]);
    break;

  case 'remove':
  case 'rm':
  case 'delete':
    removeTodo(args[1]);
    break;

  case 'clear':
    clearCompleted();
    break;

  case 'clear-all':
    clearAll();
    break;

  case 'edit':
    editTodo(args[1], args.slice(2).join(' '));
    break;

  case 'help':
  case '-h':
  case '--help':
    printHelp();
    break;

  case undefined:
    // No command provided, show the list
    listTodos();
    break;

  default:
    console.log(colorize(`Unknown command: ${command}`, COLORS.red));
    console.log('Run "todo help" for usage information.');
}
