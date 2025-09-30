import axios from "axios";
import pg from "pg";
import bodyParser from "body-parser";
import express from "express";

const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

const db = new pg.Client({
  host: "localhost",
  port: 5432,
  user: "postgres",
  password: "postgres",
  database: "book_notes",
});

db.connect();

let sortBy = "date_read";
let books = [];

async function getBooks() {
  try {
    const queryResult = await db.query(
      `SELECT * FROM books ORDER BY ${sortBy} DESC`
    );
    books = queryResult.rows;
    console.log("QUERY SUCCESSFUL");
    console.log(books);
    return books;
  } catch (err) {
    return { error: err };
  }
}

app.get("/", async (req, res) => {
  books = await getBooks();
  if (books.error) {
    console.log(`ERROR: ${books.error.message}`);
  }
  res.render("index.ejs", { books: books });
});

app.get("/sort", (req, res) => {
  sortBy = req.query.sort;
  res.redirect("/");
});

app.get("/new", (req, res) => {
  res.render("edit.ejs", { pageTitle: "New Book" });
});

app.post("/new", async (req, res) => {
  const isbn = req.body.isbn;
  const title = req.body.title;
  const author = req.body.author;
  const rating = parseInt(req.body.rating);
  const date = req.body.date;
  const notes = req.body.notes;

  try {
    await db.query(
      "INSERT INTO books (isbn, title, author, date_read, rating, notes) VALUES ($1, $2, $3, $4, $5, $6)",
      [isbn, title, author, date, rating, notes]
    );
    res.redirect("/");
  } catch (err) {
    console.log(err.message);
  }
});

app.get("/:id/edit", async (req, res) => {
  const id = parseInt(req.params.id);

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

app.post("/:id/edit", async (req, res) => {
  const id = parseInt(req.params.id);
  const isbn = req.body.isbn;
  const title = req.body.title;
  const author = req.body.author;
  const rating = parseInt(req.body.rating);
  const date = req.body.date;
  const notes = req.body.notes;

  try {
    await db.query(
      "UPDATE books SET isbn = $1, title = $2, author = $3, date_read = $4, rating = $5, notes = $6 WHERE id = $7",
      [isbn, title, author, date, rating, notes, id]
    );
    res.redirect("/");
  } catch (err) {
    console.log(err.message);
  }
});


app.post("/:id/delete", async (req, res) => {
  const id = req.params.id;
  await db.query("DELETE FROM books WHERE id = ($1)", [id]);
  res.redirect("/");
});

app.listen(port, () => {
  console.log(`listening on http://localhost:${port}`);
});
