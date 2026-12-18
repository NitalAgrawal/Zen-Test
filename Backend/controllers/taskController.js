const Task = require("../models/task");
const mongoose = require("mongoose");

const validStatuses = [
  "pending",
  "in progress",
  "completed"
];

const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

const validateTask = (body, creating = false) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Invalid request body";
  }

  if (creating || body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      return "Title is required";
    }
  }

  if (
    body.description !== undefined &&
    typeof body.description !== "string"
  ) {
    return "Description must be a string";
  }

  if (body.status !== undefined) {
    if (
      typeof body.status !== "string" ||
      !validStatuses.includes(body.status.trim().toLowerCase())
    ) {
      return "Invalid task status";
    }
  }

  return null;
};

// 1. Create Task
exports.createTask = async (req, res, next) => {
  try {
    const error = validateTask(req.body, true);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const { title, description, status } = req.body;

    const task = await Task.create({
      title,
      description,
      status: status === undefined
        ? "pending"
        : status.trim().toLowerCase(),
      user: req.user._id
    });

    return res.status(201).json({
      message: "Task created successfully",
      task
    });

  } catch (error) {
    next(error);
  }
};

// 2. Get Single Task
exports.getTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    return res.status(200).json({ task });

  } catch (error) {
    next(error);
  }
};

// 3. Update Task
exports.updateTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const error = validateTask(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const updates = {};

    if (req.body.title !== undefined) {
      updates.title = req.body.title;
    }

    if (req.body.description !== undefined) {
      updates.description = req.body.description;
    }

    if (req.body.status !== undefined) {
      updates.status = req.body.status.trim().toLowerCase();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields to update"
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    return res.status(200).json({
      message: "Task updated successfully",
      task
    });

  } catch (error) {
    next(error);
  }
};

// 4. Delete Task
exports.deleteTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    return res.status(200).json({
      message: "Task deleted successfully"
    });

  } catch (error) {
    next(error);
  }
};

// 5. Get All Tasks with Pagination
exports.getAllTasks = async (req, res, next) => {
  try {
    const {
      page = "1",
      limit = "10",
      status,
      sort = "desc"
    } = req.query;

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit)
    ) {
      return res.status(400).json({
        message: "Page and limit must be positive integers"
      });
    }

    const currentPage = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isSafeInteger(currentPage) ||
      !Number.isSafeInteger(pageSize) ||
      currentPage < 1 ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        message: "Page must be positive and limit must be between 1 and 100"
      });
    }

    if (!["asc", "desc"].includes(sort)) {
      return res.status(400).json({
        message: "Sort must be asc or desc"
      });
    }

    const filter = {
      user: req.user._id
    };

    // Filter by status
    if (status !== undefined) {
      if (
        typeof status !== "string" ||
        !validStatuses.includes(status.trim().toLowerCase())
      ) {
        return res.status(400).json({
          message: "Invalid task status"
        });
      }

      filter.status = status.trim().toLowerCase();
    }

    const skip = (currentPage - 1) * pageSize;

    if (!Number.isSafeInteger(skip)) {
      return res.status(400).json({
        message: "Page number is too large"
      });
    }

    const sortOrder = sort === "asc" ? 1 : -1;

    const totalRecords = await Task.countDocuments(filter);

    const tasks = skip >= totalRecords
      ? []
      : await Task.find(filter)
          .sort({ createdAt: sortOrder, _id: sortOrder })
          .skip(skip)
          .limit(pageSize);

    return res.status(200).json({
      tasks,
      currentPage,
      totalRecords,
      totalPages: Math.ceil(totalRecords / pageSize),
      pageSize
    });

  } catch (error) {
    next(error);
  }
};