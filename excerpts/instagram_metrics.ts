// Excerpt from the Better Influence web client (private repo), trimmed for reading.
// Logging and commented-out code are removed, and the repeated insight lookup is
// pulled into a small helper.
//
// Instagram's Graph API can filter media by date, so the last 30 days come back in
// one call, each post with its own insights (shares and reach). One reduce pass
// totals everything, and the media kit shows per-post averages plus an engagement
// rate measured against reach.

const now = Math.floor(Date.now() / 1000);
const thirtyDaysAgo = now - 30 * 24 * 60 * 60;

const ig_media_data = await fetch(
    `https://graph.facebook.com/v20.0/${ig_data.id}/media` +
        `?fields=caption,media_url,comments_count,like_count,thumbnail_url,media_type,` +
        `insights.metric(shares,reach,impressions),children{media_url,media_type}` +
        `&since=${thirtyDaysAgo}&until=${now}&access_token=${ig_data.access_token}`
);
const ig_json = await ig_media_data.json();

type Post = {
    like_count: number;
    comments_count: number;
    insights: { data: { name: string; values: { value: number }[] }[] };
};

const insight = (post: Post, name: string) =>
    post.insights.data.find((element) => element.name === name)?.values[0].value || 0;

const { totalLikes, totalComments, totalShares, totalReach } = ig_json.data.reduce(
    (acc: { totalLikes: number; totalComments: number; totalShares: number; totalReach: number }, post: Post) => {
        acc.totalLikes += post.like_count;
        acc.totalComments += post.comments_count;
        acc.totalShares += insight(post, "shares");
        acc.totalReach += insight(post, "reach");
        return acc;
    },
    { totalLikes: 0, totalComments: 0, totalShares: 0, totalReach: 0 }
);

// Engagement rate on Instagram: interactions per account reached.
const engagement_rate = ((totalLikes + totalComments + totalShares) / totalReach) * 100;

const likes = Math.round(totalLikes / ig_json.data.length);
const comments = Math.round(totalComments / ig_json.data.length);
const shares = Math.round(totalShares / ig_json.data.length);
const reach = Math.round(totalReach / ig_json.data.length);
