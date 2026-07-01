"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const ParentPermissionSchema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
    parentEmail: { type: String, required: true },
    approved: { type: Boolean, default: false },
    approvalToken: { type: String, required: true, unique: true }
}, { timestamps: true });
exports.default = (0, mongoose_1.model)('ParentPermission', ParentPermissionSchema);
