"""Configured technology news sources for FRIDAY (Expandable).

Includes international technology publications, engineering newsrooms, specialized domain feeds,
and official developer news covering AI, Semiconductors, Cybersecurity, Cloud, Software, and Robotics.
"""

from typing import List, Union
from app.services.news.sources.api_source import HackerNewsSource
from app.services.news.sources.rss_source import RSSNewsSource

# Expandable registry of free, public, reliable tech news sources:
CONFIGURED_SOURCES: List[Union[RSSNewsSource, HackerNewsSource]] = [
    # 1. TechCrunch (Broad industry, startups, AI, venture funding)
    RSSNewsSource(
        name="TechCrunch",
        feed_url="https://techcrunch.com/feed/",
        category_hint="Startups and Technology Business",
    ),
    # 2. The Verge (Consumer tech, chips, software, platform announcements)
    RSSNewsSource(
        name="The Verge",
        feed_url="https://www.theverge.com/rss/index.xml",
        category_hint="Software and Developer Technology",
    ),
    # 3. Ars Technica (Deep architecture, semiconductor, cybersecurity, scientific tech)
    RSSNewsSource(
        name="Ars Technica",
        feed_url="https://feeds.arstechnica.com/arstechnica/technology-lab",
        category_hint="Semiconductors and Hardware",
    ),
    # 4. Wired (Global technology, security, AI, internet culture)
    RSSNewsSource(
        name="Wired Tech",
        feed_url="https://www.wired.com/feed/category/business/latest/rss",
        category_hint="Emerging Technologies",
    ),
    # 5. BleepingComputer (Dedicated Cybersecurity, malware, ransomware, zero-days)
    RSSNewsSource(
        name="BleepingComputer",
        feed_url="https://www.bleepingcomputer.com/feed/",
        category_hint="Cybersecurity",
    ),
    # 6. Tom's Hardware (Dedicated Semiconductor, CPUs, GPUs, architecture & chips)
    RSSNewsSource(
        name="Tom's Hardware",
        feed_url="https://www.tomshardware.com/feeds/all",
        category_hint="Semiconductors and Hardware",
    ),
    # 7. SiliconAngle (Cloud Computing, enterprise infrastructure, data centers, hyperscalers)
    RSSNewsSource(
        name="SiliconAngle",
        feed_url="https://siliconangle.com/feed/",
        category_hint="Cloud Computing",
    ),
    # 8. MIT Technology Review (Emerging tech, robotics, biotech, frontier research)
    RSSNewsSource(
        name="MIT Technology Review",
        feed_url="https://www.technologyreview.com/feed/",
        category_hint="Emerging Technologies",
    ),
    # 9. NVIDIA Official Newsroom (Verified GPU, AI computing, data center releases & official media)
    RSSNewsSource(
        name="NVIDIA Newsroom",
        feed_url="https://nvidianews.nvidia.com/releases.xml",
        category_hint="Semiconductors and Hardware",
    ),
    # 10. Google AI Official Blog (Verified Gemini, DeepMind, frontier AI research & media)
    RSSNewsSource(
        name="Google AI Blog",
        feed_url="https://blog.google/technology/ai/rss/",
        category_hint="Artificial Intelligence",
    ),
    # 11. Google News Technology (Real-time global technology news aggregation)
    RSSNewsSource(
        name="Google News Tech",
        feed_url="https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en",
        category_hint="Artificial Intelligence",
    ),
    # 12. Google News AI & Robotics (Specific robotics, automation, LLM coverage)
    RSSNewsSource(
        name="Google News AI & Robotics",
        feed_url="https://news.google.com/rss/search?q=Artificial+Intelligence+OR+Robotics+OR+Humanoid&hl=en-US&gl=US&ceid=US:en",
        category_hint="Robotics and Automation",
    ),
    # 13. Google News Semiconductor Industry (Broad chip coverage: NVIDIA, TSMC, Intel, AMD, Qualcomm, ASML)
    RSSNewsSource(
        name="Google News Semiconductor",
        feed_url="https://news.google.com/rss/search?q=Semiconductor+OR+NVIDIA+OR+TSMC+OR+AMD+OR+Intel+chips&hl=en-US&gl=US&ceid=US:en",
        category_hint="Semiconductors and Hardware",
    ),
    # 14. Hacker News Official API (Developer, open source, engineering breakthroughs)
    HackerNewsSource(
        name="Hacker News",
        limit=15,
    ),
]
