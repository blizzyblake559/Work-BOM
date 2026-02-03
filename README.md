# Todo CLI

A simple command-line todo list tool built with Node.js.

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd Work-BOM

# Install globally (optional)
npm link
```

## Usage

### Commands

| Command | Description |
|---------|-------------|
| `todo add <task>` | Add a new todo item |
| `todo list` | List pending todos |
| `todo list all` | List all todos (including completed) |
| `todo done <id>` | Mark a todo as completed |
| `todo undone <id>` | Mark a todo as not completed |
| `todo remove <id>` | Remove a todo item |
| `todo edit <id> <text>` | Edit a todo's text |
| `todo clear` | Remove all completed todos |
| `todo clear-all` | Remove all todos |
| `todo help` | Show help message |

### Examples

```bash
# Add a new task
todo add "Buy groceries"
todo add "Finish the report"

# List pending tasks
todo list

# List all tasks including completed
todo list all

# Mark a task as done (use the ID shown in the list)
todo done abc12

# Edit a task
todo edit abc12 "Buy groceries and cook dinner"

# Remove a task
todo remove abc12

# Clear completed tasks
todo clear
```

## Data Storage

Todos are stored in `~/.todo-cli/todos.json` in your home directory.

## Running Without Installation

```bash
# Using npm script
npm run todo add "My task"
npm run todo list

# Or directly with node
node src/index.js add "My task"
node src/index.js list
```

## License

MIT
