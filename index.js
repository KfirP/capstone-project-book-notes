import axios from "axios";
import pg from "pg";
import bodyParser from "body-parser";
import express from "express";
import dotenv from "dotenv";
import { body, param, validationResult } from "express-validator";

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Add request size limits to prevent DoS attacks
app.use(bodyParser.urlencoded({ 
  extended: true, 
  limit: '10mb', // Limit request size
  parameterLimit: 100 // Limit number of parameters
}));
app.use(express.static("public"));

const db = new pg.Client({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "book_notes",
});

// Database connection with error handling and retry logic
let isConnected = false;
let connectionRetries = 0;
const MAX_RETRIES = 5;
const RETRY_DELAY = 3000; // 3 seconds

async function connectToDatabase() {
  try {
    console.log('Attempting to connect to database...');
    await db.connect();
    isConnected = true;
    connectionRetries = 0;
    console.log('✅ Successfully connected to PostgreSQL database');
    
    // Add connection event listeners
    db.on('error', (err) => {
      console.error('❌ Database connection error:', err);
      isConnected = false;
      
      // Attempt to reconnect
      setTimeout(connectToDatabase, RETRY_DELAY);
    });
    
    db.on('end', () => {
      console.log('🔌 Database connection ended');
      isConnected = false;
    });
    
  } catch (err) {
    console.error(`❌ Database connection failed (attempt ${connectionRetries + 1}/${MAX_RETRIES}):`, err.message);
    connectionRetries++;
    
    if (connectionRetries < MAX_RETRIES) {
      console.log(`⏳ Retrying connection in ${RETRY_DELAY / 1000} seconds...`);
      setTimeout(connectToDatabase, RETRY_DELAY);
    } else {
      console.error('💥 Max connection retries exceeded. Please check your database configuration.');
      console.error('Make sure PostgreSQL is running and your .env file has correct credentials.');
      process.exit(1);
    }
  }
}

// Helper function to check if database is connected
function isDatabaseConnected() {
  return isConnected;
}

// Initialize database connection
connectToDatabase();

// Middleware to check database connection for routes that need it
function requireDatabaseConnection(req, res, next) {
  if (!isDatabaseConnected()) {
    console.error('Database connection unavailable for route:', req.path);
    return res.status(503).send(`
      <html>
        <head><title>Service Unavailable</title></head>
        <body>
          <h1>Service Temporarily Unavailable</h1>
          <p>We're experiencing database connectivity issues. Please try again in a few moments.</p>
          <p><a href="/">Retry</a></p>
        </body>
      </html>
    `);
  }
  next();
}

// Input validation rules
const bookValidationRules = [
  body('isbn')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('ISBN must be less than 50 characters')
    .matches(/^[0-9X-]*$/)
    .withMessage('ISBN can only contain numbers, X, and hyphens'),
    
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters')
    .escape(), // Prevent XSS
    
  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Author must be between 1 and 100 characters')
    .escape(), // Prevent XSS
    
  body('rating')
    .isInt({ min: 0, max: 10 })
    .withMessage('Rating must be a number between 0 and 10'),
    
  body('date')
    .isISO8601()
    .withMessage('Date must be a valid date')
    .toDate(),
    
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Notes must be less than 2000 characters')
    .escape() // Prevent XSS
];

// ID parameter validation
const idValidationRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer')
    .toInt()
];

// Validation error handler middleware
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => `${error.path}: ${error.msg}`).join('<br>');
    console.error('Validation errors:', errors.array());
    
    return res.status(400).send(`
      <html>
        <head><title>Invalid Input</title></head>
        <body>
          <h1>Invalid Input Provided</h1>
          <p><strong>Please correct the following errors:</strong></p>
          <p style="color: red;">${errorMessages}</p>
          <p><a href="javascript:history.back()">Go Back</a> | <a href="/">Home</a></p>
        </body>
      </html>
    `);
  }
  
  next();
}

// Whitelist of allowed sort columns to prevent SQL injection
const allowedSortColumns = ['date_read', 'rating', 'title', 'author', 'id'];

async function getBooks(sortBy = 'date_read') {
  try {
    // Check database connection status
    if (!isDatabaseConnected()) {
      console.error('Database is not connected');
      return { error: new Error('Database connection unavailable') };
    }
    
    // Validate sortBy parameter against whitelist
    if (!allowedSortColumns.includes(sortBy)) {
      console.error(`Invalid sort parameter: ${sortBy}`);
      sortBy = 'date_read'; // fallback to default
    }
    
    const queryResult = await db.query(
      `SELECT * FROM books ORDER BY ${sortBy} DESC`
    );
    const books = queryResult.rows; // Local variable instead of global
    console.log("QUERY SUCCESSFUL");
    console.log(`Retrieved ${books.length} books sorted by ${sortBy}`);
    return books;
  } catch (err) {
    console.error('Error in getBooks:', err.message);
    return { error: err };
  }
}

app.get("/", requireDatabaseConnection, async (req, res) => {
  // Get sort parameter from query string, default to 'date_read'
  const sortBy = req.query.sort || 'date_read';
  
  const books = await getBooks(sortBy);
  if (books.error) {
    console.log(`ERROR: ${books.error.message}`);
    // Return a user-friendly error page instead of broken template
    return res.status(500).send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h1>Unable to load books</h1>
          <p>We're experiencing technical difficulties. Please try again later.</p>
          <p><a href="/">Retry</a></p>
        </body>
      </html>
    `);
  }
  
  // Pass both books and current sort parameter to template
  res.render("index.ejs", { 
    books: books, 
    currentSort: sortBy 
  });
});

app.get("/sort", requireDatabaseConnection, (req, res) => {
  const requestedSort = req.query.sort;
  
  // Validate sort parameter against whitelist
  if (allowedSortColumns.includes(requestedSort)) {
    // Redirect to home page with sort parameter in URL
    res.redirect(`/?sort=${requestedSort}`);
  } else {
    console.warn(`Invalid sort parameter rejected: ${requestedSort}`);
    // Redirect to home page with default sort
    res.redirect('/?sort=date_read');
  }
});

app.get("/new", (req, res) => {
  res.render("edit.ejs", { pageTitle: "New Book" });
});

app.post("/new", requireDatabaseConnection, bookValidationRules, handleValidationErrors, async (req, res) => {
  // Input is already validated and sanitized by middleware
  const { isbn, title, author, rating, date, notes } = req.body;

  try {
    await db.query(
      "INSERT INTO books (isbn, title, author, date_read, rating, notes) VALUES ($1, $2, $3, $4, $5, $6)",
      [isbn, title, author, date, rating, notes]
    );
    res.redirect("/");
  } catch (err) {
    console.error('Error creating new book:', err.message);
    
    // Handle specific database errors
    let errorMessage = 'Unable to save book';
    if (err.code === '23505') { // Unique constraint violation
      errorMessage = 'A book with this information already exists';
    } else if (err.code === '23514') { // Check constraint violation
      errorMessage = 'Invalid data provided (check rating is 0-10)';
    }
    
    res.status(500).send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h1>${errorMessage}</h1>
          <p>Please check your input and try again.</p>
          <p><a href="javascript:history.back()">Go Back</a> | <a href="/">Home</a></p>
        </body>
      </html>
    `);
  }
});

app.get("/:id/edit", requireDatabaseConnection, idValidationRules, handleValidationErrors, async (req, res) => {
  // ID is already validated and converted to integer by middleware
  const id = req.params.id;

  try {
    const result = await db.query("SELECT * FROM books WHERE id = $1", [id]);

    if (result.rows.length === 0) {
      console.log(`Book with id ${id} not found`);
      return res.redirect("/");
    }

    const bookToEdit = result.rows[0];
    res.render("edit.ejs", { pageTitle: "Edit Book", book: bookToEdit });
  } catch (err) {
    console.log(err.message);
    res.redirect("/");
  }
});

app.post("/:id/edit", requireDatabaseConnection, [...idValidationRules, ...bookValidationRules], handleValidationErrors, async (req, res) => {
  // Input is already validated and sanitized by middleware
  const id = req.params.id;
  const { isbn, title, author, rating, date, notes } = req.body;

  try {
    await db.query(
      "UPDATE books SET isbn = $1, title = $2, author = $3, date_read = $4, rating = $5, notes = $6 WHERE id = $7",
      [isbn, title, author, date, rating, notes, id]
    );
    res.redirect("/");
  } catch (err) {
    console.error('Error updating book:', err.message);
    
    // Handle specific database errors
    let errorMessage = 'Unable to update book';
    if (err.code === '23505') { // Unique constraint violation
      errorMessage = 'A book with this information already exists';
    } else if (err.code === '23514') { // Check constraint violation
      errorMessage = 'Invalid data provided (check rating is 0-10)';
    }
    
    res.status(500).send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h1>${errorMessage}</h1>
          <p>Please check your input and try again.</p>
          <p><a href="javascript:history.back()">Go Back</a> | <a href="/">Home</a></p>
        </body>
      </html>
    `);
  }
});


app.post("/:id/delete", requireDatabaseConnection, idValidationRules, handleValidationErrors, async (req, res) => {
  // ID is already validated and converted to integer by middleware
  const id = req.params.id;
  
  try {
    
    const result = await db.query("DELETE FROM books WHERE id = $1", [id]);
    
    if (result.rowCount === 0) {
      console.log(`No book found with ID ${id} for deletion`);
      // Still redirect to home page, book might have already been deleted
    } else {
      console.log(`Successfully deleted book with ID ${id}`);
    }
    
    res.redirect("/");
  } catch (err) {
    console.error('Error deleting book:', err.message);
    res.status(500).send(`
      <html>
        <head><title>Error</title></head>
        <body>
          <h1>Unable to delete book</h1>
          <p>We're experiencing technical difficulties. Please try again later.</p>
          <p><a href="/">Go back to books</a></p>
        </body>
      </html>
    `);
  }
});

app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});

// Graceful shutdown handling
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT. Shutting down gracefully...');
  
  try {
    if (isDatabaseConnected()) {
      await db.end();
      console.log('💾 Database connection closed.');
    }
    console.log('✅ Server shut down complete.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM. Shutting down gracefully...');
  
  try {
    if (isDatabaseConnected()) {
      await db.end();
      console.log('💾 Database connection closed.');
    }
    console.log('✅ Server shut down complete.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

//TODO: use open library API to fetch book covers (currently offline i guess)
