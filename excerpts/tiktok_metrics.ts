// Excerpt from the Better Influence web client (private repo), trimmed for reading.
// Logging and commented-out code are removed, and the 30-day constant is named.
//
// Brands want a creator's recent numbers, not their lifetime totals. TikTok's
// video list API returns 20 videos a page, newest first, with no date filter.
// So the client pages through it and stops at the first video older than 30 days,
// then averages likes, comments, shares, and views over that window.

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

let videos: TTVideo[] = [];
let hasMore = true;
let cursor = "";
while (hasMore) {
    const response = await fetch(
        "https://open.tiktokapis.com/v2/video/list/?fields=id,like_count,comment_count,share_count,view_count,create_time",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${userdata?.tt_credentials?.access_token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                max_count: 20,
                ...(cursor !== "" && { cursor }),
            }),
        }
    );
    const data = await response.json();

    // Videos come newest first, so the first old one marks the end of the window.
    const index = data.data.videos.findIndex(
        (video: TTVideo) => Date.now() - video.create_time * 1000 > THIRTY_DAYS_MS
    );
    if (index !== -1) {
        videos = [...videos, ...data.data.videos.slice(0, index)];
        break;
    }
    videos = [...videos, ...data.data.videos];

    hasMore = data.data.has_more;
    if (hasMore) {
        cursor = data.data.cursor;
    }
}

const totallikes = videos.reduce((acc, video) => acc + video.like_count, 0);
const totalcomments = videos.reduce((acc, video) => acc + video.comment_count, 0);
const totalshares = videos.reduce((acc, video) => acc + video.share_count, 0);
const totalviews = videos.reduce((acc, video) => acc + video.view_count, 0);

const avglikes = Math.round(totallikes / videos.length);
const avgcomments = Math.round(totalcomments / videos.length);
const avgshares = Math.round(totalshares / videos.length);
const avgviews = Math.round(totalviews / videos.length);

// Engagement rate on TikTok: interactions per view.
const engagement_rate = ((totallikes + totalcomments + totalshares) / totalviews) * 100;

// A creator with no videos in the window gets zeros instead of NaN on their media kit.
setTTData({
    ...tt_user_json.data.user,
    engagement_rate: isNaN(engagement_rate) ? 0 : engagement_rate,
    avglikes: isNaN(avglikes) ? 0 : avglikes,
    avgcomments: isNaN(avgcomments) ? 0 : avgcomments,
    avgshares: isNaN(avgshares) ? 0 : avgshares,
    avgviews: isNaN(avgviews) ? 0 : avgviews,
});
