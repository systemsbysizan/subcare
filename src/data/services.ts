export interface Service {
  name: string
  category: string
  // The website used to fetch the service icon. Left out when there is none.
  domain?: string
}

// Popular subscription services. The category must be one of the
// CATEGORIES in validation.ts. No prices are stored here, because prices
// are different in each country and change often.
export const SERVICES: Service[] = [
  { name: 'Netflix', category: 'Entertainment', domain: 'netflix.com' },
  { name: 'Disney+', category: 'Entertainment', domain: 'disneyplus.com' },
  { name: 'Hulu', category: 'Entertainment', domain: 'hulu.com' },
  { name: 'Amazon Prime', category: 'Entertainment', domain: 'amazon.com' },
  { name: 'Amazon Prime Video', category: 'Entertainment', domain: 'primevideo.com' },
  { name: 'HBO Max', category: 'Entertainment', domain: 'hbomax.com' },
  { name: 'Apple TV+', category: 'Entertainment', domain: 'tv.apple.com' },
  { name: 'Paramount+', category: 'Entertainment', domain: 'paramountplus.com' },
  { name: 'Peacock', category: 'Entertainment', domain: 'peacocktv.com' },
  { name: 'Crunchyroll', category: 'Entertainment', domain: 'crunchyroll.com' },
  { name: 'YouTube Premium', category: 'Entertainment', domain: 'youtube.com' },
  { name: 'YouTube Music', category: 'Entertainment', domain: 'music.youtube.com' },
  { name: 'Spotify', category: 'Entertainment', domain: 'spotify.com' },
  { name: 'Apple Music', category: 'Entertainment', domain: 'music.apple.com' },
  { name: 'Amazon Music', category: 'Entertainment', domain: 'music.amazon.com' },
  { name: 'Deezer', category: 'Entertainment', domain: 'deezer.com' },
  { name: 'Tidal', category: 'Entertainment', domain: 'tidal.com' },
  { name: 'SoundCloud', category: 'Entertainment', domain: 'soundcloud.com' },
  { name: 'Audible', category: 'Entertainment', domain: 'audible.com' },
  { name: 'Kindle Unlimited', category: 'Entertainment', domain: 'amazon.com' },
  { name: 'Twitch', category: 'Entertainment', domain: 'twitch.tv' },
  { name: 'Xbox Game Pass', category: 'Entertainment', domain: 'xbox.com' },
  { name: 'PlayStation Plus', category: 'Entertainment', domain: 'playstation.com' },
  { name: 'Nintendo Switch Online', category: 'Entertainment', domain: 'nintendo.com' },
  { name: 'EA Play', category: 'Entertainment', domain: 'ea.com' },
  { name: 'Airtel Xstream Play', category: 'Entertainment', domain: 'airtelxstream.in' },
  { name: 'Zee5', category: 'Entertainment', domain: 'zee5.com' },
  { name: 'SonyLIV', category: 'Entertainment', domain: 'sonyliv.com' },
  { name: 'Chorki', category: 'Entertainment', domain: 'chorki.com' },
  { name: 'Bongo', category: 'Entertainment', domain: 'bongobd.com' },
  { name: 'Hoichoi', category: 'Entertainment', domain: 'hoichoi.tv' },
  { name: 'Toffee', category: 'Entertainment', domain: 'toffeelive.com' },

  { name: 'ChatGPT Plus', category: 'AI Tools', domain: 'chatgpt.com' },
  { name: 'Claude Pro', category: 'AI Tools', domain: 'claude.ai' },
  { name: 'Google Gemini', category: 'AI Tools', domain: 'gemini.google.com' },
  { name: 'Perplexity Pro', category: 'AI Tools', domain: 'perplexity.ai' },
  { name: 'Midjourney', category: 'AI Tools', domain: 'midjourney.com' },
  { name: 'Jasper', category: 'AI Tools', domain: 'jasper.ai' },
  { name: 'Cursor', category: 'AI Tools', domain: 'cursor.com' },

  { name: 'Adobe Creative Cloud', category: 'Design', domain: 'adobe.com' },
  { name: 'Adobe Photoshop', category: 'Design', domain: 'adobe.com' },
  { name: 'Adobe Lightroom', category: 'Design', domain: 'adobe.com' },
  { name: 'Adobe Premiere Pro', category: 'Design', domain: 'adobe.com' },
  { name: 'Canva Pro', category: 'Design', domain: 'canva.com' },
  { name: 'Figma', category: 'Design', domain: 'figma.com' },
  { name: 'Framer', category: 'Design', domain: 'framer.com' },
  { name: 'Envato Elements', category: 'Design', domain: 'envato.com' },
  { name: 'Shutterstock', category: 'Design', domain: 'shutterstock.com' },
  { name: 'Freepik', category: 'Design', domain: 'freepik.com' },

  { name: 'GitHub', category: 'Development', domain: 'github.com' },
  { name: 'GitHub Copilot', category: 'Development', domain: 'github.com' },
  { name: 'GitLab', category: 'Development', domain: 'gitlab.com' },
  { name: 'JetBrains', category: 'Development', domain: 'jetbrains.com' },
  { name: 'Vercel', category: 'Development', domain: 'vercel.com' },
  { name: 'Netlify', category: 'Development', domain: 'netlify.com' },
  { name: 'Cloudflare', category: 'Development', domain: 'cloudflare.com' },
  { name: 'Amazon AWS', category: 'Development', domain: 'aws.amazon.com' },
  { name: 'Google Cloud', category: 'Development', domain: 'cloud.google.com' },
  { name: 'Microsoft Azure', category: 'Development', domain: 'azure.microsoft.com' },
  { name: 'DigitalOcean', category: 'Development', domain: 'digitalocean.com' },
  { name: 'Heroku', category: 'Development', domain: 'heroku.com' },
  { name: 'Replit', category: 'Development', domain: 'replit.com' },
  { name: 'Namecheap', category: 'Development', domain: 'namecheap.com' },
  { name: 'GoDaddy', category: 'Development', domain: 'godaddy.com' },

  { name: 'Notion', category: 'Productivity', domain: 'notion.so' },
  { name: 'Microsoft 365', category: 'Productivity', domain: 'microsoft.com' },
  { name: 'Google Workspace', category: 'Productivity', domain: 'workspace.google.com' },
  { name: 'Evernote', category: 'Productivity', domain: 'evernote.com' },
  { name: 'Todoist', category: 'Productivity', domain: 'todoist.com' },
  { name: 'Trello', category: 'Productivity', domain: 'trello.com' },
  { name: 'Asana', category: 'Productivity', domain: 'asana.com' },
  { name: 'Slack', category: 'Productivity', domain: 'slack.com' },
  { name: 'Zoom', category: 'Productivity', domain: 'zoom.us' },
  { name: 'Grammarly', category: 'Productivity', domain: 'grammarly.com' },

  { name: 'iCloud+', category: 'Utilities', domain: 'icloud.com' },
  { name: 'Google One', category: 'Utilities', domain: 'one.google.com' },
  { name: 'Dropbox', category: 'Utilities', domain: 'dropbox.com' },
  { name: 'OneDrive', category: 'Utilities', domain: 'onedrive.com' },
  { name: 'NordVPN', category: 'Utilities', domain: 'nordvpn.com' },
  { name: 'ExpressVPN', category: 'Utilities', domain: 'expressvpn.com' },
  { name: 'Proton', category: 'Utilities', domain: 'proton.me' },
  { name: '1Password', category: 'Utilities', domain: '1password.com' },
  { name: 'LastPass', category: 'Utilities', domain: 'lastpass.com' },
  { name: 'Bitwarden', category: 'Utilities', domain: 'bitwarden.com' },
  { name: 'Norton', category: 'Utilities', domain: 'norton.com' },
  { name: 'McAfee', category: 'Utilities', domain: 'mcafee.com' },
  { name: 'Internet (Wi-Fi)', category: 'Utilities' },

  { name: 'Duolingo', category: 'Education', domain: 'duolingo.com' },
  { name: 'Coursera', category: 'Education', domain: 'coursera.org' },
  { name: 'Udemy', category: 'Education', domain: 'udemy.com' },
  { name: 'Skillshare', category: 'Education', domain: 'skillshare.com' },
  { name: 'LinkedIn Learning', category: 'Education', domain: 'linkedin.com' },
  { name: 'MasterClass', category: 'Education', domain: 'masterclass.com' },
  { name: 'Brilliant', category: 'Education', domain: 'brilliant.org' },

  { name: 'LinkedIn Premium', category: 'Business', domain: 'linkedin.com' },
  { name: 'QuickBooks', category: 'Business', domain: 'quickbooks.intuit.com' },
  { name: 'Shopify', category: 'Business', domain: 'shopify.com' },
  { name: 'Mailchimp', category: 'Business', domain: 'mailchimp.com' },
  { name: 'HubSpot', category: 'Business', domain: 'hubspot.com' },
  { name: 'Zapier', category: 'Business', domain: 'zapier.com' },
  { name: 'Wix', category: 'Business', domain: 'wix.com' },
  { name: 'Squarespace', category: 'Business', domain: 'squarespace.com' },

  { name: 'Uber One', category: 'Other', domain: 'uber.com' },
  { name: 'Strava', category: 'Other', domain: 'strava.com' },
  { name: 'Headspace', category: 'Other', domain: 'headspace.com' },
  { name: 'Calm', category: 'Other', domain: 'calm.com' },
  { name: 'Medium', category: 'Other', domain: 'medium.com' },
  { name: 'Gym membership', category: 'Other' },
]

const DOMAIN_BY_NAME = new Map<string, string | undefined>(
  SERVICES.map((s) => [s.name.toLowerCase(), s.domain]),
)

// Finds the website of a service by its name. Custom names return nothing.
export function domainFor(name: string): string | undefined {
  return DOMAIN_BY_NAME.get(name.trim().toLowerCase())
}