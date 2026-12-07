// Excerpt from the Better Influence web client (private repo), trimmed for reading.
// Logging and commented-out code are removed. The API base URL is a placeholder.
//
// The media kit reads a creator's TikTok stats straight from the TikTok API with
// the access token stored on their profile. When TikTok says the token is invalid,
// the client picks one of two recoveries:
//   - the refresh token has also expired, so the creator has to link TikTok again
//   - the refresh token still works, so the API service swaps it for a new access
//     token (and saves it to the database), and the request is retried

const API_BASE = "https://api.example.com";

let tt_user = await fetch(
    "https://open.tiktokapis.com/v2/user/info/?fields=avatar_url,avatar_large_url,display_name,username,follower_count,likes_count,video_count",
    { headers: { Authorization: `Bearer ${userdata.tt_credentials?.access_token}` } }
);
let tt_user_json = await tt_user.json();

if (tt_user_json.error && tt_user_json.error.message !== "") {
    if (tt_user_json.error.code === "access_token_invalid") {
        if ((userdata.tt_credentials?.refresh_expires_in as number) < Date.now() && setTiktokData) {
            // Refresh token expired: send the creator back through TikTok's OAuth flow.
            fetch(API_BASE + "/link-tiktok", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session?.access_token}`,
                },
            })
                .then((response) => response.json())
                .then((data) => {
                    window.location.href = data.message;
                })
                .catch(() => toastError("Error linking TikTok account. Please try again later."));
            return;
        } else {
            // Refresh token still valid: get a new access token, then retry.
            const response = await fetch(API_BASE + "/refresh-token", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    refresh_token: userdata.tt_credentials?.refresh_token,
                    creator_email: userdata.email,
                }),
            });
            const data = await response.json();
            if (response.status !== 200) {
                throw new Error("Error refreshing TikTok token");
            }

            tt_user = await fetch(
                "https://open.tiktokapis.com/v2/user/info/?fields=avatar_url,avatar_large_url,display_name,username",
                { headers: { Authorization: `Bearer ${data.access_token}` } }
            );
            tt_user_json = await tt_user.json();
        }
    }
}
