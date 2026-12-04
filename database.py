import hashlib
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any

from config import settings

_LOCK = threading.RLock()


def _ensure_db_dir() -> Path:
    db_path = Path(settings.DATABASE_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return db_path


@contextmanager
def get_conn():
    db_path = _ensure_db_dir()
    with _LOCK:
        conn = sqlite3.connect(str(db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


def _generate_memo(telegram_id: int) -> str:
    digest = hashlib.sha1(f"playerok:{telegram_id}".encode()).hexdigest().upper()
    return f"GM{digest[:7]}"


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                telegram_id INTEGER PRIMARY KEY,
                username TEXT DEFAULT '',
                first_name TEXT DEFAULT 'User',
                photo_url TEXT DEFAULT '',
                ton_balance REAL DEFAULT 0.0,
                rub_balance REAL DEFAULT 0.0,
                bought_count INTEGER DEFAULT 0,
                sold_count INTEGER DEFAULT 0,
                turnover_ton REAL DEFAULT 0.0,
                deposit_memo TEXT UNIQUE,
                language TEXT DEFAULT 'system',
                display_currency TEXT DEFAULT 'TON',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS gifts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                number INTEGER NOT NULL,
                collection TEXT NOT NULL,
                price_ton REAL NOT NULL DEFAULT 0.0,
                bg_gradient TEXT NOT NULL,
                pattern_color TEXT NOT NULL,
                icon_type TEXT NOT NULL,
                owner_id INTEGER,
                status TEXT NOT NULL DEFAULT 'listed', -- listed | inventory | sold
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS favorites (
                user_id INTEGER NOT NULL,
                gift_id INTEGER NOT NULL,
                PRIMARY KEY (user_id, gift_id),
                FOREIGN KEY (user_id) REFERENCES users(telegram_id) ON DELETE CASCADE,
                FOREIGN KEY (gift_id) REFERENCES gifts(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS offers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sender_id INTEGER NOT NULL,
                receiver_id INTEGER NOT NULL,
                gift_id INTEGER NOT NULL,
                amount_ton REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending', -- pending | accepted | declined | cancelled
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (sender_id) REFERENCES users(telegram_id),
                FOREIGN KEY (gift_id) REFERENCES gifts(id)
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                tx_type TEXT NOT NULL, -- deposit_ton | deposit_stars | deposit_rub | withdraw | swap | buy | sell
                amount_ton REAL DEFAULT 0.0,
                amount_rub REAL DEFAULT 0.0,
                amount_stars INTEGER DEFAULT 0,
                title TEXT NOT NULL,
                subtitle TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'completed',
                external_ref TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(telegram_id)
            );

            CREATE TABLE IF NOT EXISTS top_deals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                gift_name TEXT NOT NULL,
                gift_number INTEGER NOT NULL,
                icon_type TEXT NOT NULL,
                bg_gradient TEXT NOT NULL,
                buyer_name TEXT NOT NULL,
                deal_date TEXT NOT NULL,
                price_ton REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS top_buyers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                buyer_name TEXT NOT NULL,
                purchases_count INTEGER NOT NULL,
                total_ton REAL NOT NULL
            );
            """
        )

        # Seed showcase gifts if empty
        existing_gifts = conn.execute("SELECT COUNT(*) FROM gifts").fetchone()[0]
        if existing_gifts == 0:
            seed_gifts = [
                ("Lunar Snake", 36270, "Lunar Snake", 5.91, "linear-gradient(135deg, #c97a5b 0%, #8e4c36 100%)", "#a95d42", "snake_gold", 0, "listed"),
                ("Lunar Snake", 82893, "Lunar Snake", 5.91, "linear-gradient(135deg, #52a49c 0%, #2a6864 100%)", "#3c857e", "snake_purple", 0, "listed"),
                ("Lol Pop", 165425, "Lol Pop", 5.93, "linear-gradient(135deg, #9865c4 0%, #5c3386 100%)", "#7a4ca5", "lolpop", 0, "listed"),
                ("Big Year", 71531, "Big Year", 5.95, "linear-gradient(135deg, #749852 0%, #44622a 100%)", "#5b7d3d", "bigyear", 0, "listed"),
                ("Plush Pepe", 934, "Plush Pepe", 99.90, "linear-gradient(135deg, #4f7b82 0%, #2b4a50 100%)", "#3b6168", "pepe", 0, "listed"),
                ("Sakura Flower", 49643, "Sakura Flower", 67.50, "linear-gradient(135deg, #333538 0%, #1c1d1f 100%)", "#28292c", "sakura", 0, "listed"),
                ("Low Rider", 16593, "Low Rider", 66.60, "linear-gradient(135deg, #6d3d4a 0%, #44212b 100%)", "#572f3a", "lowrider", 0, "listed"),
                ("Durov's Cap", 1896, "Durov's Cap", 59.90, "linear-gradient(135deg, #655ee0 0%, #3d36a3 100%)", "#5049c2", "cap", 0, "listed"),
                ("Loot Bag", 5888, "Loot Bag", 58.80, "linear-gradient(135deg, #7f7b72 0%, #524f49 100%)", "#68645d", "lootbag", 0, "listed"),
                ("Algorithm Cup", 64, "Algorithm Cup", 50.00, "linear-gradient(135deg, #8c8a83 0%, #5b5954 100%)", "#73716b", "cup", 0, "listed"),
                ("Plush Pepe", 1848, "Plush Pepe", 112.00, "linear-gradient(135deg, #4b61d1 0%, #2a398f 100%)", "#3a4cb0", "pepe_orange", 0, "listed"),
                ("Lunar Snake", 14092, "Lunar Snake", 6.10, "linear-gradient(135deg, #c97a5b 0%, #8e4c36 100%)", "#a95d42", "snake_gold", 0, "listed"),
            ]
            conn.executemany(
                """
                INSERT INTO gifts (name, number, collection, price_ton, bg_gradient, pattern_color, icon_type, owner_id, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_gifts,
            )

        # Seed top deals if empty (exact match to screenshot 22843.jpg)
        existing_deals = conn.execute("SELECT COUNT(*) FROM top_deals").fetchone()[0]
        if existing_deals == 0:
            seed_deals = [
                ("Plush Pepe", 934, "pepe", "linear-gradient(135deg, #577b82 0%, #334e54 100%)", "moonrider60", "21.10.2026", 9999),
                ("Plush Pepe", 1848, "pepe_orange", "linear-gradient(135deg, #4c5fd6 0%, #2b3896 100%)", "Alex", "09.10.2026", 9999),
                ("Sakura Flower", 49643, "sakura", "linear-gradient(135deg, #272729 0%, #171719 100%)", "Kai Л.", "10.09.2026", 6753),
                ("Low Rider", 16593, "lowrider", "linear-gradient(135deg, #5d3640 0%, #3b1e25 100%)", "Liam C.", "07.10.2026", 6666),
                ("Durov's Cap", 1896, "cap", "linear-gradient(135deg, #625de3 0%, #3d37a8 100%)", "nightowl7", "03.11.2026", 5999),
                ("Loot Bag", 5888, "lootbag", "linear-gradient(135deg, #77746d 0%, #4e4c47 100%)", "Никита", "23.09.2026", 5888),
                ("Algorithm Cup", 64, "cup", "linear-gradient(135deg, #8b8982 0%, #5a5853 100%)", "quietstorm67", "15.09.2026", 5000),
            ]
            conn.executemany(
                """
                INSERT INTO top_deals (gift_name, gift_number, icon_type, bg_gradient, buyer_name, deal_date, price_ton)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                seed_deals,
            )

        # Seed top buyers if empty (exact match to screenshot 22844.jpg)
        existing_buyers = conn.execute("SELECT COUNT(*) FROM top_buyers").fetchone()[0]
        if existing_buyers == 0:
            seed_buyers = [
                ("Артём Р.", 75, 53582),
                ("Даша", 75, 40745),
                ("Марк", 52, 39089),
                ("Ivan P.", 32, 38133),
                ("Соня К.", 39, 36188),
                ("Тимур Р.", 26, 29478),
                ("Артём К.", 22, 29354),
                ("Марк В.", 36, 28406),
            ]
            conn.executemany(
                """
                INSERT INTO top_buyers (buyer_name, purchases_count, total_ton)
                VALUES (?, ?, ?)
                """,
                seed_buyers,
            )


def upsert_user(
    telegram_id: int,
    username: str = "",
    first_name: str = "User",
    photo_url: str = "",
) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE telegram_id = ?", (telegram_id,)
        ).fetchone()
        if row is None:
            memo = _generate_memo(telegram_id)
            conn.execute(
                """
                INSERT INTO users (telegram_id, username, first_name, photo_url, deposit_memo)
                VALUES (?, ?, ?, ?, ?)
                """,
                (telegram_id, username, first_name, photo_url, memo),
            )
        else:
            conn.execute(
                """
                UPDATE users
                SET username = CASE WHEN ? != '' THEN ? ELSE username END,
                    first_name = CASE WHEN ? != '' THEN ? ELSE first_name END,
                    photo_url = CASE WHEN ? != '' THEN ? ELSE photo_url END
                WHERE telegram_id = ?
                """,
                (username, username, first_name, first_name, photo_url, photo_url, telegram_id),
            )
        updated = conn.execute(
            "SELECT * FROM users WHERE telegram_id = ?", (telegram_id,)
        ).fetchone()
        return dict(updated)


def get_user(telegram_id: int) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE telegram_id = ?", (telegram_id,)
        ).fetchone()
        return dict(row) if row else None


def record_transaction(
    conn: sqlite3.Connection,
    user_id: int,
    tx_type: str,
    title: str,
    subtitle: str = "",
    amount_ton: float = 0.0,
    amount_rub: float = 0.0,
    amount_stars: int = 0,
    status: str = "completed",
    external_ref: str = "",
) -> None:
    conn.execute(
        """
        INSERT INTO transactions (
            user_id, tx_type, amount_ton, amount_rub, amount_stars, title, subtitle, status, external_ref
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (user_id, tx_type, amount_ton, amount_rub, amount_stars, title, subtitle, status, external_ref),
    )


def credit_user_ton(
    telegram_id: int,
    amount_ton: float,
    tx_type: str,
    title: str,
    subtitle: str = "",
    amount_stars: int = 0,
    external_ref: str = "",
) -> bool:
    with get_conn() as conn:
        if external_ref:
            dup = conn.execute(
                "SELECT id FROM transactions WHERE external_ref = ?", (external_ref,)
            ).fetchone()
            if dup:
                return False
        user = conn.execute(
            "SELECT telegram_id FROM users WHERE telegram_id = ?", (telegram_id,)
        ).fetchone()
        if not user:
            return False
        conn.execute(
            "UPDATE users SET ton_balance = ROUND(ton_balance + ?, 4) WHERE telegram_id = ?",
            (amount_ton, telegram_id),
        )
        record_transaction(
            conn,
            user_id=telegram_id,
            tx_type=tx_type,
            title=title,
            subtitle=subtitle,
            amount_ton=amount_ton,
            amount_stars=amount_stars,
            external_ref=external_ref,
        )
        return True
