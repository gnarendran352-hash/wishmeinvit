"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
var migrate_categories_1 = require("./migrate-categories");
var migrate_settings_1 = require("./migrate-settings");
var migrate_users_1 = require("./migrate-users");
var migrate_admins_1 = require("./migrate-admins");
var migrate_templates_1 = require("./migrate-templates");
var migrate_pages_1 = require("./migrate-pages");
var migrate_blog_1 = require("./migrate-blog");
var migrate_invitations_1 = require("./migrate-invitations");
var migrate_orders_1 = require("./migrate-orders");
var firebase_admin_setup_1 = require("./firebase-admin-setup");
function migrateAll() {
    return __awaiter(this, void 0, void 0, function () {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t;
        return __generator(this, function (_u) {
            switch (_u.label) {
                case 0:
                    console.log('STARTING PHASE 3 MIGRATION\n===========================');
                    return [4 /*yield*/, (0, migrate_categories_1.migrateCategories)()];
                case 1:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_settings_1.migrateSettings)()];
                case 2:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_users_1.migrateUsers)()];
                case 3:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_admins_1.migrateAdmins)()];
                case 4:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_templates_1.migrateTemplates)()];
                case 5:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_pages_1.migratePages)()];
                case 6:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_blog_1.migrateBlog)()];
                case 7:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_invitations_1.migrateInvitations)()];
                case 8:
                    _u.sent();
                    return [4 /*yield*/, (0, migrate_orders_1.migrateOrders)()];
                case 9:
                    _u.sent();
                    console.log('MIGRATION COMPLETE!');
                    // Verification
                    console.log('\n--- Verification Report ---');
                    _b = (_a = console).log;
                    _c = ['Categories:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.templateCategory.count()];
                case 10:
                    _b.apply(_a, _c.concat([_u.sent()]));
                    _e = (_d = console).log;
                    _f = ['Settings:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.systemSetting.count()];
                case 11:
                    _e.apply(_d, _f.concat([_u.sent()]));
                    _h = (_g = console).log;
                    _j = ['Users:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.user.count()];
                case 12:
                    _h.apply(_g, _j.concat([_u.sent()]));
                    _l = (_k = console).log;
                    _m = ['Templates:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.template.count()];
                case 13:
                    _l.apply(_k, _m.concat([_u.sent()]));
                    _p = (_o = console).log;
                    _q = ['Invitations:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.invitation.count()];
                case 14:
                    _p.apply(_o, _q.concat([_u.sent()]));
                    _s = (_r = console).log;
                    _t = ['Orders:'];
                    return [4 /*yield*/, firebase_admin_setup_1.prisma.order.count()];
                case 15:
                    _s.apply(_r, _t.concat([_u.sent()]));
                    return [2 /*return*/];
            }
        });
    });
}
migrateAll().catch(console.error).finally(function () { return process.exit(0); });
