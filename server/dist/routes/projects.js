"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Project_1 = __importDefault(require("../models/Project"));
const clerk_1 = require("../middleware/clerk");
const router = (0, express_1.Router)();
// GET all projects for active student user
router.get('/', clerk_1.authenticateClerkToken, async (req, res) => {
    try {
        const projects = await Project_1.default.find({ ownerId: req.userId }).sort({ updatedAt: -1 });
        // Map _id to id for client compatibility
        const mappedProjects = projects.map(p => ({
            id: p._id.toString(),
            title: p.title,
            config: p.config,
            ownerId: p.ownerId.toString(),
            createdAt: p.createdAt,
            updatedAt: p.updatedAt
        }));
        res.json({ projects: mappedProjects });
    }
    catch (error) {
        res.status(500).json({ error: 'DATABASE ERROR' });
    }
});
// POST to save or update project config
router.post('/', clerk_1.authenticateClerkToken, async (req, res) => {
    try {
        const { id, title, config } = req.body;
        if (!title || !config) {
            res.status(400).json({ error: 'MISSING PARAMETERS: TITLE AND CONFIG ARE REQUIRED' });
            return;
        }
        if (id) {
            // Update existing project
            const updated = await Project_1.default.findOneAndUpdate({ _id: id, ownerId: req.userId }, { title, config }, { new: true });
            if (!updated) {
                res.status(404).json({ error: 'PROJECT NOT FOUND OR ACCESS DENIED' });
                return;
            }
            res.json({
                message: 'PROJECT UPDATED',
                project: {
                    id: updated._id.toString(),
                    title: updated.title,
                    config: updated.config,
                    ownerId: updated.ownerId.toString(),
                    createdAt: updated.createdAt,
                    updatedAt: updated.updatedAt
                }
            });
        }
        else {
            // Create new project
            if (!req.userId) {
                res.status(401).json({ error: 'UNAUTHORIZED: MISSING OWNER' });
                return;
            }
            const created = await Project_1.default.create({
                title,
                config,
                ownerId: req.userId
            });
            res.status(201).json({
                message: 'PROJECT GENERATED',
                project: {
                    id: created._id.toString(),
                    title: created.title,
                    config: created.config,
                    ownerId: created.ownerId.toString(),
                    createdAt: created.createdAt,
                    updatedAt: created.updatedAt
                }
            });
        }
    }
    catch (error) {
        res.status(500).json({ error: 'DATABASE ERROR' });
    }
});
// DELETE a project
router.delete('/:id', clerk_1.authenticateClerkToken, async (req, res) => {
    try {
        const projectId = req.params.id;
        const deleted = await Project_1.default.findOneAndDelete({ _id: projectId, ownerId: req.userId });
        if (!deleted) {
            res.status(404).json({ error: 'PROJECT NOT FOUND OR ACCESS DENIED' });
            return;
        }
        res.json({ message: 'PROJECT DELETED' });
    }
    catch (error) {
        res.status(500).json({ error: 'DATABASE ERROR' });
    }
});
exports.default = router;
