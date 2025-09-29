import axios from "axios";
import pg from "pg";
import bodyParser from "body-parser";
import express from "express";

const app = express();
const port = 3000;

app.get("/", (req, res) => {
    res.render("index.ejs");
});

app.post("/new", (req, res) => {
    res.render("edit.ejs", { pageTitle: "New Book" });
})

app.post("/edit", (req, res) => {
    res.render("edit.ejs", { pageTitle: "Edit Book" });
})

app.listen(port, () => {
  console.log(`listening on http://localhost:${port}`);
});
