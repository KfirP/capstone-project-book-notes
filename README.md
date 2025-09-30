# Book Notes Application

A full-stack web application for managing personal book notes, built with Node.js, Express, PostgreSQL, and EJS templating.

## Features

- Add new books with ISBN, title, author, rating, and notes
- View all books with sorting options (by date, rating, title, author)
- Edit existing book entries
- Delete books from collection
- Server-side rendering with EJS templates
- Comprehensive input validation and sanitization
- XSS protection and SQL injection prevention
- User-friendly error handling

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn package manager

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd capstone-project_book-notes
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
   - Copy `.env.example` to `.env`
   - Update the database credentials in `.env` file:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_postgres_username
   DB_PASSWORD=your_postgres_password
   DB_NAME=book_notes
   PORT=3000
   ```

4. Create the PostgreSQL database and table:
```sql
CREATE DATABASE book_notes;

\c book_notes;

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

5. Start the application:
```bash
npm start
```

The application will be available at `http://localhost:3000`

## Usage

- **Home Page**: View all books with sorting options
- **Add New Book**: Click "New Book" to add a new entry
- **Edit Book**: Click "EDIT" on any book to modify its details
- **Delete Book**: Click "REMOVE" to delete a book
- **Sort Books**: Use the sort buttons to order by date or rating

## Project Structure

```
├── index.js          # Main application file
├── package.json      # Dependencies and scripts
├── views/
│   ├── index.ejs     # Home page template
│   └── edit.ejs      # Add/Edit book template
├── public/
│   └── styles/       # CSS files
├── .env.example      # Environment variables template
└── README.md         # This file
```

## Input Validation

The application includes comprehensive input validation:

- **Title**: Required, 1-200 characters, HTML escaped
- **Author**: Required, 1-100 characters, HTML escaped  
- **ISBN**: Optional, max 50 characters, numbers/X/hyphens only
- **Rating**: Integer between 0-10
- **Date**: Valid ISO date format
- **Notes**: Optional, max 2000 characters, HTML escaped
- **IDs**: Positive integers only

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `postgres` |
| `DB_NAME` | Database name | `book_notes` |
| `PORT` | Application port | `3000` |

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.