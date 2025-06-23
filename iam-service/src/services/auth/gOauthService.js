
import { oauth2Client } from "../../config/gOauth.js";
import { findUser } from "./authService.js";

export const refreshAccessToken = async(userId) => {
    const user = await findUser({ id: userId });
  
    if (!user || !user.oauthRefreshToken) {
      throw new Error("User refresh token not found");
    }
  
    oauth2Client.setCredentials({ refresh_token: user.oauthRefreshToken });
    const { credentials } = await oauth2Client.refreshAccessToken();
    return credentials.access_token;
}
