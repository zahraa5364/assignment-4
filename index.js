const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());

const USERS_FILE = path.join(__dirname, "users.json");

function readUsers(callback) {
    fs.readFile(USERS_FILE, "utf8", (err, data) => {
        if (err) {
            if (err.code === "ENOENT") return callback(null, []);
            return callback(err);
        }

        try {
            const users = data ? JSON.parse(data) : [];
            callback(null, users);
        } catch {
            callback(null, []);
        }
    });
}

function writeUsers(users, callback) {
    fs.writeFile(
        USERS_FILE,
        JSON.stringify(users, null, 2),
        callback
    );
}

app.post("/user", (req, res) => {
    const { name, email, age } = req.body;

    if (!name || !email || typeof age !== "number") {
        return res
            .status(400)
            .json({ message: "Name, email, and age (number) are required" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        if (users.some(u => u.email === email)) {
            return res.status(409).json({ message: "Email already exists" });
        }

        const newUser = {
            id: Date.now(),
            name,
            email,
            age
        };

        users.push(newUser);

        writeUsers(users, err => {
            if (err) return res.status(500).json({ message: "File write error" });
            res.status(201).json({ message: "User added", user: newUser });
        });
    });
});

app.patch("/user/:id", (req, res) => {
    const userId = Number(req.params.id);
    const { name, email, age } = req.body;

    if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        const user = users.find(u => u.id === userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (email && users.some(u => u.email === email && u.id !== userId)) {
            return res.status(409).json({ message: "Email already exists" });
        }

        if (name !== undefined) user.name = name;
        if (email !== undefined) user.email = email;
        if (age !== undefined) {
            if (typeof age !== "number") {
                return res.status(400).json({ message: "Age must be a number" });
            }
            user.age = age;
        }

        writeUsers(users, err => {
            if (err) return res.status(500).json({ message: "File write error" });
            res.json({ message: "User updated", user });
        });
    });
});

app.delete("/user/:id", (req, res) => {
    const userId = Number(req.params.id);

    if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        const index = users.findIndex(u => u.id === userId);
        if (index === -1) {
            return res.status(404).json({ message: "User not found" });
        }

        const deletedUser = users.splice(index, 1)[0];

        writeUsers(users, err => {
            if (err) return res.status(500).json({ message: "File write error" });
            res.json({ message: "User deleted", user: deletedUser });
        });
    });
});

app.get("/user", (req, res) => {
    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });
        res.json(users);
    });
});

app.get("/user/:id", (req, res) => {
    const userId = Number(req.params.id);

    if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        const user = users.find(u => u.id === userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        res.json(user);
    });
});

app.get("/user/getByName", (req, res) => {
    const { name } = req.query;

    if (!name) {
        return res.status(400).json({ message: "Name is required" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        const user = users.find(
            u => u.name.toLowerCase() === name.toLowerCase()
        );

        if (!user) return res.status(404).json({ message: "User not found" });

        res.json(user);
    });
});

app.get("/user/filter", (req, res) => {
    const minAge = Number(req.query.minAge);

    if (isNaN(minAge)) {
        return res.status(400).json({ message: "minAge is required and must be a number" });
    }

    readUsers((err, users) => {
        if (err) return res.status(500).json({ message: "File read error" });

        const filtered = users.filter(u => u.age >= minAge);
        res.json(filtered);
    });
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
