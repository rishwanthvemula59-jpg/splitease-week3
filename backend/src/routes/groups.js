const express = require('express');
const mongoose = require('mongoose');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const auth = require('../middleware/auth');

const router = express.Router();

// Every route under /api/groups requires a valid JWT
router.use(auth);

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Returns the group only if it exists AND belongs to the logged-in user.
// Returns null otherwise so callers consistently respond with 404.
async function findOwnedGroup(groupId, userId) {
  if (!isValidId(groupId)) return null;
  return Group.findOne({ _id: groupId, owner: userId });
}

function cleanMembersInput(members) {
  if (!Array.isArray(members)) return null;
  return members
    .map((m) => (typeof m === 'string' ? m.trim() : ''))
    .filter(Boolean);
}

function matchGroupMember(members, candidate) {
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  return members.find((m) => m.toLowerCase() === trimmed.toLowerCase()) || null;
}

// GET /api/groups — list only the logged-in user's groups
router.get('/', async (req, res, next) => {
  try {
    const groups = await Group.find({ owner: req.user.id }).sort({ createdAt: -1 });
    return res.json(groups);
  } catch (err) {
    next(err);
  }
});

// POST /api/groups — create a new group owned by the logged-in user
router.post('/', async (req, res, next) => {
  try {
    const { name, members } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Group name must be at least 2 characters long.' });
    }

    const cleanedMembers = cleanMembersInput(members);
    if (!cleanedMembers || cleanedMembers.length < 2 || cleanedMembers.length > 6) {
      return res.status(400).json({ error: 'A group must have between 2 and 6 members.' });
    }

    const lowerNames = cleanedMembers.map((m) => m.toLowerCase());
    if (new Set(lowerNames).size !== lowerNames.length) {
      return res.status(400).json({ error: 'Member names must be unique within a group.' });
    }

    const group = await Group.create({
      name: name.trim(),
      owner: req.user.id,
      members: cleanedMembers,
    });

    return res.status(201).json(group);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors)[0]?.message || 'Invalid group details.';
      return res.status(400).json({ error: firstMessage });
    }
    next(err);
  }
});

// GET /api/groups/:id — get a single owned group
router.get('/:id', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }
    return res.json(group);
  } catch (err) {
    next(err);
  }
});

// PUT /api/groups/:id — stretch goal: rename group or add a member
router.put('/:id', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    const { name, newMember } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({ error: 'Group name must be at least 2 characters long.' });
      }
      group.name = name.trim();
    }

    if (newMember !== undefined) {
      if (typeof newMember !== 'string' || !newMember.trim()) {
        return res.status(400).json({ error: 'Member name cannot be empty.' });
      }
      const trimmedMember = newMember.trim();
      if (group.members.length >= 6) {
        return res.status(400).json({ error: 'A group can have at most 6 members.' });
      }
      const alreadyExists = group.members.some(
        (m) => m.toLowerCase() === trimmedMember.toLowerCase()
      );
      if (alreadyExists) {
        return res.status(400).json({ error: `${trimmedMember} is already in this group.` });
      }
      group.members = [...group.members, trimmedMember];
    }

    await group.save();
    return res.json(group);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors)[0]?.message || 'Invalid group update.';
      return res.status(400).json({ error: firstMessage });
    }
    next(err);
  }
});

// DELETE /api/groups/:id — delete a group and all its expenses
router.delete('/:id', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    await Expense.deleteMany({ group: group._id });
    await group.deleteOne();

    return res.json({ message: 'Group and its expenses deleted.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:id/expenses — list expenses for an owned group
router.get('/:id/expenses', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    const expenses = await Expense.find({ group: group._id }).sort({ date: -1, createdAt: -1 });
    return res.json(expenses);
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:id/expenses — add an expense (paidBy must be a group member)
router.post('/:id/expenses', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    const { description, amount, paidBy, date } = req.body || {};

    if (!description || typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ error: 'Description is required.' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a number greater than 0.' });
    }

    const matchedMember = matchGroupMember(group.members, paidBy);
    if (!matchedMember) {
      return res.status(400).json({
        error: `paidBy must be one of the group members: ${group.members.join(', ')}.`,
      });
    }

    let expenseDate = new Date();
    if (date) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: 'Invalid date value.' });
      }
      expenseDate = parsed;
    }

    const expense = await Expense.create({
      group: group._id,
      description: description.trim(),
      amount: Math.round(numericAmount * 100) / 100,
      paidBy: matchedMember,
      date: expenseDate,
    });

    return res.status(201).json(expense);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors)[0]?.message || 'Invalid expense details.';
      return res.status(400).json({ error: firstMessage });
    }
    next(err);
  }
});

// PUT /api/groups/:id/expenses/:expenseId — edit an expense
router.put('/:id/expenses/:expenseId', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    if (!isValidId(req.params.expenseId)) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const expense = await Expense.findOne({ _id: req.params.expenseId, group: group._id });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const { description, amount, paidBy, date } = req.body || {};

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ error: 'Description cannot be empty.' });
      }
      expense.description = description.trim();
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ error: 'Amount must be a number greater than 0.' });
      }
      expense.amount = Math.round(numericAmount * 100) / 100;
    }

    if (paidBy !== undefined) {
      const matchedMember = matchGroupMember(group.members, paidBy);
      if (!matchedMember) {
        return res.status(400).json({
          error: `paidBy must be one of the group members: ${group.members.join(', ')}.`,
        });
      }
      expense.paidBy = matchedMember;
    }

    if (date !== undefined) {
      const parsed = new Date(date);
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: 'Invalid date value.' });
      }
      expense.date = parsed;
    }

    await expense.save();
    return res.json(expense);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMessage = Object.values(err.errors)[0]?.message || 'Invalid expense update.';
      return res.status(400).json({ error: firstMessage });
    }
    next(err);
  }
});

// DELETE /api/groups/:id/expenses/:expenseId — delete an expense
router.delete('/:id/expenses/:expenseId', async (req, res, next) => {
  try {
    const group = await findOwnedGroup(req.params.id, req.user.id);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    if (!isValidId(req.params.expenseId)) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const deleted = await Expense.findOneAndDelete({
      _id: req.params.expenseId,
      group: group._id,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    return res.json({ message: 'Expense deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
