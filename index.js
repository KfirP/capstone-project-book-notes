import axios from "axios";
import pg from "pg";
import bodyParser from "body-parser";
import express from "express";

const app = express();
const port = 3000;

app.listen(port, ()=>{
    console.log(`listening on http://localhost:${port}`);
})