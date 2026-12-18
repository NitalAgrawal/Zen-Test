const express = require("express");
const protect = require("../middlewares/authMiddleware");

const {
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getAllTasks
} = require("../controllers/taskController");

const router = express.Router();


router.use(protect);

router.post("/", createTask);
router.get("/", getAllTasks);
router.get("/:id", getTask);
router.put("/:id", updateTask);
router.patch("/:id", updateTask);
router.delete("/:id", deleteTask);

module.exports = router;