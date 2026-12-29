const express = require('express');
const app = express();
app.use(express.json());
let students = [];

app.post('/students', (req, res) => {
    const student = req.body;
    students.push(student);
    res.status(201).json({
        message: "Student added successfully",
        student: student
    });
});


app.get('/students', (req, res) => {
    res.json(students);
});

app.get('/students/:id', (req, res) => {
    const student = students.find(s => s.id == req.params.id);
    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }
    res.json(student);
});

app.put('/students/:id', (req, res) => {
    const student = students.find(s => s.id == req.params.id);

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    student.name = req.body.name || student.name;
    student.age = req.body.age || student.age;
    student.course = req.body.course || student.course;

    res.json({
        message: "Student updated successfully",
        student: student
    });
});
app.listen(3000, () => {
    console.log("Server running on port 3000");
});