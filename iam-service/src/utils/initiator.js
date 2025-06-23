import { createSuperAdmin } from "../services/auth/authService.js";

export default async (server) => {   
    await createSuperAdmin({ fullName: "Super Admin", username: "Super Admin", email: process.env.ADMIN_EMAIL, mobileNo: "8754858660", password: process.env.ADMIN_PASS });
};
