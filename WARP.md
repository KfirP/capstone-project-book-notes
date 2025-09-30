# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a full-stack web application for managing personal book notes, built as a capstone project. It's a Node.js/Express application using PostgreSQL database and EJS templating for server-side rendering.

## Development Commands

### Running the Application
```powershell
# Install dependencies
npm install

# Start the development server
node index.js
```
The application runs on `http://localhost:3000` by default.

### Database Setup
The application expects a PostgreSQL database named `book_notes` running locally with:
- Host: localhost
- Port: 5432
- Username: postgres
- Password: postgres

Required database table structure:
```sql
CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  isbn VARCHAR,
  title VARCHAR NOT NULL,
  author VARCHAR NOT NULL,
  date_read DATE,
  rating INTEGER CHECK (rating >= 0 AND rating <= 10),
  notes TEXT
);
```

## Architecture

### Application Structure
- **Single-file Express app** (`index.js`) - Contains all routes, database logic, and server configuration
- **PostgreSQL integration** via `pg` client with direct SQL queries (no ORM)
- **Server-side rendering** with EJS templates in `views/` directory
- **Static assets** served from `public/` directory

### Key Components

**Database Connection**: PostgreSQL client connection with robust error handling, automatic retry logic (5 attempts), and graceful shutdown. Connection status is monitored throughout application lifecycle.

**Route Structure**:
- `GET /` - Home page displaying all books with sorting capability
- `GET /sort?sort=<field>` - Sort books by date_read or rating
- `GET /new` - New book form
- `POST /new` - Create new book entry
- `GET /:id/edit` - Edit existing book form
- `POST /:id/edit` - Update existing book
- `POST /:id/delete` - Delete book entry

**Views**:
- `index.ejs` - Main book listing page with sort controls
- `edit.ejs` - Shared template for both new/edit book forms (conditional rendering based on pageTitle)

**Data Flow**: Routes directly execute SQL queries using parameterized statements. No validation middleware or error handling middleware - errors are caught in try/catch blocks and logged to console.

### Development Notes

**ES Modules**: Project uses `"type": "module"` in package.json, so use ES6 import/export syntax.

**Database Queries**: All database operations use parameterized queries to prevent SQL injection. The `sortBy` global variable controls ORDER BY clause (potential SQL injection point to be aware of).

**Future Enhancement**: Comment in code mentions planned integration with Open Library API for book covers (currently offline).

**Error Handling**: Comprehensive error handling with user-friendly error pages, database connection validation middleware, and proper HTTP status codes. All database operations include retry logic and graceful degradation.
