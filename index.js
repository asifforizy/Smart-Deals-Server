const express = require("express");
const cors = require("cors");
require('dotenv').config()
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

const app = express();
const port = process.env.PORT || 3000;

// middleware
app.use(cors());
app.use(express.json());

// smartDBuser
// UBc72WU5A4b3dIAh


const uri = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-6pk8apo-shard-00-00.hr3iszz.mongodb.net:27017,ac-6pk8apo-shard-00-01.hr3iszz.mongodb.net:27017,ac-6pk8apo-shard-00-02.hr3iszz.mongodb.net:27017/?ssl=true&replicaSet=atlas-bn2j42-shard-0&authSource=admin&appName=Cluster0`;

// const uri =
  // "mongodb+srv://smartDBuser:UPyPHLIaIOqR31fa@cluster0.hr3iszz.mongodb.net/?appName=Cluster0";

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// FIX: global collections (important)
let productsCollection;
let bidsCollection;
let userCollection;

// Root route
app.get("/", (req, res) => {
  res.send("Smart deals server running");
});

// Mongo connection
async function run() {
  try {
    await client.connect();

    const db = client.db("smart_DB");

    // FIX: assign globally (NOT const)
    productsCollection = db.collection("products");
    bidsCollection = db.collection("bids");
    userCollection = db.collection("users");

    console.log("MongoDB connected successfully");

    // ================= USERS =================

    app.post("/users", async (req, res) => {
      try {
        const newUser = req.body;

        const existingUser = await userCollection.findOne({
          email: newUser.email,
        });

        if (existingUser) {
          return res.send({ message: "User already exists" });
        }

        const result = await userCollection.insertOne(newUser);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to create user" });
      }
    });

    // ================= PRODUCTS =================

    app.post("/products", async (req, res) => {
      try {
        const result = await productsCollection.insertOne(req.body);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to insert product" });
      }
    });

    app.get("/products", async (req, res) => {
      try {
        const email = req.query.email;
        const query = email ? { email } : {};

        const result = await productsCollection.find(query).toArray();
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to get products" });
      }
    });

    app.get("/latest-products", async (req, res) => {
      try {
        const result = await productsCollection
          .find()
          .sort({ created_at: -1 })
          .limit(6)
          .toArray();

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to get latest products" });
      }
    });

    // ✅ FIXED: single product (CRITICAL)
    app.get("/products/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ error: "Invalid product ID" });
        }

        const result = await productsCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!result) {
          return res.status(404).send({ error: "Product not found" });
        }

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Server error" });
      }
    });

    app.delete("/products/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ error: "Invalid ID" });
        }

        const result = await productsCollection.deleteOne({
          _id: new ObjectId(id),
        });

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Delete failed" });
      }
    });

    app.patch("/products/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ error: "Invalid ID" });
        }

        const updatedProduct = req.body;

        const result = await productsCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              name: updatedProduct.name,
              price: updatedProduct.price,
            },
          }
        );

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Update failed" });
      }
    });

    // ================= BIDS =================

    app.get("/bids", async (req, res) => {
      try {
        const email = req.query.email;
        const query = email ? { buyer_email: email } : {};

        const result = await bidsCollection.find(query).toArray();
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to get bids" });
      }
    });

    app.post("/bids", async (req, res) => {
      try {
        const result = await bidsCollection.insertOne(req.body);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to add bid" });
      }
    });

    app.get("/bids/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ error: "Invalid ID" });
        }

        const result = await bidsCollection.findOne({
          _id: new ObjectId(id),
        });

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to get bid" });
      }
    });

    app.delete("/bids/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ error: "Invalid ID" });
        }

        const query = {_id: new ObjectId(id)}
        const result = await bidsCollection.deleteOne(query);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Delete failed" });
      }
    });

    app.get("/products/bids/:id", async (req, res) => {
      try {
        const productId = req.params.id;

        const result = await bidsCollection
          .find({ product: productId })
          .sort({ bid_price: -1 })
          .toArray();

        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to get product bids" });
      }
    });
  } catch (error) {
    console.error("MongoDB connection error:", error);
  }
}

run();

// Start server
app.listen(port, () => {
  console.log(`Smart server running at: http://localhost:${port}`);
});