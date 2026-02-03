import fs from 'fs';
import path from 'path';
import os from 'os';

const DATA_DIR = path.join(os.homedir(), '.todo-cli');
const DATA_FILE = path.join(DATA_DIR, 'todos.json');

/**
 * Ensure the data directory exists
 */
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Load todos from storage
 * @returns {Array} Array of todo objects
 */
export function loadTodos() {
  ensureDataDir();

  if (!fs.existsSync(DATA_FILE)) {
    return [];
  }

  try {
    const data = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading todos:', error.message);
    return [];
  }
}

/**
 * Save todos to storage
 * @param {Array} todos - Array of todo objects
 */
export function saveTodos(todos) {
  ensureDataDir();

  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2));
  } catch (error) {
    console.error('Error saving todos:', error.message);
  }
}

/**
 * Generate a unique ID for a todo
 * @returns {string} Unique ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}
