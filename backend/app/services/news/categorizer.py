"""Rule-based technology news categorizer (Stage 10).

Assigns one of FRIDAY's 8 core technology categories based on keywords, company names,
and domain patterns. Generates keyword tags for discovery.
"""

from typing import List, Tuple

# Categories aligned with FRIDAY design and requirements:
# 1. Artificial Intelligence
# 2. Semiconductors and Chips
# 3. Cybersecurity
# 4. Cloud Computing
# 5. Software and Developer Technology
# 6. Robotics and Automation
# 7. Startups and Technology Business
# 8. Technology Careers and Jobs
# 9. Emerging Technologies

CATEGORY_RULES = {
    "Artificial Intelligence": {
        "keywords": [
            "ai", "artificial intelligence", "deepmind", "openai", "chatgpt", "gpt-4",
            "gpt-5", "claude", "anthropic", "meta ai", "llama", "gemini", "copilot",
            "generative ai", "large language model", "llm", "neural network", "machine learning",
            "transformer", "reasoning model", "agentic", "diffusion model", "deep learning",
            "reinforcement learning", "hugging face", "mistral", "xai", "grok", "ai agent"
        ],
        "weight": 2.0
    },
    "Semiconductors and Hardware": {
        "keywords": [
            "semiconductor", "chip", "chiplet", "chips", "gpu", "gpus", "cpu", "cpus",
            "nvidia", "amd", "intel", "tsmc", "asml", "qualcomm", "arm", "broadcom",
            "samsung semiconductor", "apple silicon", "m3", "m4", "snapdragon", "wafer",
            "lithography", "euv", "nanometer", "fab", "foundry", "hbm", "high bandwidth memory",
            "ddr5", "interposer", "transistor", "silicon", "tensor processing unit", "tpu", "npu"
        ],
        "weight": 2.0
    },
    "Cybersecurity": {
        "keywords": [
            "cybersecurity", "security", "hacker", "hacking", "breach", "data breach",
            "ransomware", "vulnerability", "cve", "zero-day", "malware", "phishing",
            "encryption", "cryptography", "infosec", "ddos", "exploit", "cisa",
            "authentication", "firewall", "cyberattack", "spyware", "backdoor", "zero trust"
        ],
        "weight": 1.8
    },
    "Cloud Computing": {
        "keywords": [
            "cloud", "aws", "amazon web services", "azure", "google cloud", "gcp",
            "data center", "datacenter", "serverless", "kubernetes", "k8s", "docker",
            "cloud infrastructure", "hyperscaler", "cloud storage", "hybrid cloud",
            "distributed systems", "cloud compute", "multi-cloud", "saas", "paas"
        ],
        "weight": 1.6
    },
    "Software and Developer Technology": {
        "keywords": [
            "software", "programming", "developer", "coding", "python", "rust", "golang",
            "javascript", "typescript", "c++", "linux", "open-source", "github", "gitlab",
            "api", "sdk", "framework", "database", "postgres", "sqlite", "webassembly",
            "operating system", "devops", "kernel", "ide", "vscode", "compiler"
        ],
        "weight": 1.4
    },
    "Robotics and Automation": {
        "keywords": [
            "robot", "robotics", "humanoid", "boston dynamics", "figure ai", "optimus",
            "automation", "autonomous", "drone", "sensor fusion", "lidar", "computer vision",
            "warehouse automation", "robotic arm", "quadruped", "robotic"
        ],
        "weight": 1.8
    },
    "Startups and Technology Business": {
        "keywords": [
            "startup", "startups", "funding", "seed round", "series a", "series b", "series c",
            "venture capital", "vc", "ipo", "acquisition", "acquired", "merger",
            "valuation", "revenue", "earnings", "antitrust", "ftc", "sec filing", "sec", "fintech"
        ],
        "weight": 1.3
    },
    "Technology Careers and Jobs": {
        "keywords": [
            "job", "jobs", "hiring", "layoff", "layoffs", "internship", "internships",
            "career", "careers", "recruitment", "engineer salary", "compensation",
            "workforce", "graduate hiring", "talent", "headcount", "hiring freeze"
        ],
        "weight": 1.9
    },
    "Emerging Technologies": {
        "keywords": [
            "quantum computing", "qubit", "quantum", "superconductor", "fusion energy",
            "brain-computer interface", "neuralink", "biotech", "synthetic biology",
            "neuromorphic", "spintronics", "photonics", "solid state battery"
        ],
        "weight": 1.8
    },
}

# Major global tech companies for discovery tagging and filtering
MAJOR_TECH_COMPANIES = [
    "NVIDIA", "Google", "OpenAI", "Anthropic", "Microsoft", "Apple", "AMD",
    "Intel", "Meta", "Amazon", "Tesla", "Qualcomm", "TSMC", "Broadcom",
    "ASML", "Samsung", "xAI", "IBM", "Oracle", "Cisco", "Salesforce",
    "Adobe", "Sony", "DeepMind", "Mistral", "ARM"
]


def categorize_article(title: str, description: str, source_category: str = "") -> Tuple[str, List[str]]:
    """Determines the primary category and relevant tags for a tech article based on title & description."""
    text = f"{title} {description}".lower()
    scores = {}
    tags_found = []
    company_tags = []

    # 1. Company Detection across global tech organizations
    for comp in MAJOR_TECH_COMPANIES:
        c_lower = comp.lower()
        if c_lower in text:
            company_tags.append(comp)

    # 2. Category Scoring
    for category, config in CATEGORY_RULES.items():
        score = 0.0
        for kw in config["keywords"]:
            # Title matches are weighted significantly higher than description matches
            if kw in title.lower():
                score += config["weight"] * 2.5
                if kw not in tags_found and len(kw) > 2:
                    tags_found.append(kw.title())
            elif kw in text:
                score += config["weight"] * 1.0
                if kw not in tags_found and len(kw) > 2:
                    tags_found.append(kw.title())
        scores[category] = score

    # Bonus if source metadata explicitly matched
    if source_category:
        for cat in CATEGORY_RULES:
            if source_category.lower() in cat.lower():
                scores[cat] += 3.0

    best_category, highest_score = max(scores.items(), key=lambda item: item[1])

    # Default fallback if general tech news with no strong domain match
    if highest_score < 1.0:
        best_category = "Software and Developer Technology"

    # Combine company tags first, then topic tags, limited to 6
    all_tags = company_tags + [t for t in tags_found if t not in company_tags]
    return best_category, all_tags[:6]


# Convenience export list of all 8 core categories
CATEGORIES = list(CATEGORY_RULES.keys())

