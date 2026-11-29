"""Fills every table with demo data (10+ rows each).

    python manage.py seed_data          # only if the database is empty
    python manage.py seed_data --reset  # delete demo data and seed again

All demo users have the password  cinelist2026
"""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import connection, transaction

from accounts.models import Profile
from movies.models import Director, Genre, Movie, Review, WatchlistItem

DEMO_PASSWORD = "cinelist2026"

GENRES = [
    ("Sci-Fi", "🚀"), ("Drama", "🎭"), ("Animation", "🧸"), ("Comedy", "😂"), ("Crime", "🕵️"),
    ("Thriller", "😱"), ("Adventure", "🗺️"), ("Fantasy", "🐉"), ("Romance", "💘"),
    ("History", "📜"), ("Mystery", "🔍"), ("Action", "💥"),
]

DIRECTORS = [
    ("Christopher Nolan", "United Kingdom", 1970), ("Hayao Miyazaki", "Japan", 1941),
    ("Bong Joon-ho", "South Korea", 1969), ("Denis Villeneuve", "Canada", 1967),
    ("Wes Anderson", "USA", 1969), ("Quentin Tarantino", "USA", 1963),
    ("Frank Darabont", "France", 1959), ("Peter Jackson", "New Zealand", 1961),
    ("Damien Chazelle", "USA", 1985), ("Martin Scorsese", "USA", 1942),
    ("Greta Gerwig", "USA", 1983), ("David Fincher", "USA", 1962),
]

# title, year, director, genres, description
MOVIES = [
    ("Interstellar", 2014, "Christopher Nolan", ["Sci-Fi", "Drama", "Adventure"], "Explorers travel through a wormhole to save humanity."),
    ("Inception", 2010, "Christopher Nolan", ["Sci-Fi", "Action", "Thriller"], "A thief steals secrets by entering people's dreams."),
    ("The Dark Knight", 2008, "Christopher Nolan", ["Action", "Crime", "Drama"], "Batman faces the Joker in a fight for Gotham's soul."),
    ("Spirited Away", 2001, "Hayao Miyazaki", ["Animation", "Fantasy", "Adventure"], "A girl gets lost in a world of spirits."),
    ("My Neighbor Totoro", 1988, "Hayao Miyazaki", ["Animation", "Fantasy"], "Two sisters meet friendly forest spirits."),
    ("Parasite", 2019, "Bong Joon-ho", ["Thriller", "Drama", "Comedy"], "A poor family slowly infiltrates a rich household."),
    ("Dune", 2021, "Denis Villeneuve", ["Sci-Fi", "Adventure"], "A noble family fights for control of a desert planet."),
    ("Arrival", 2016, "Denis Villeneuve", ["Sci-Fi", "Drama", "Mystery"], "A linguist learns to talk with visitors from space."),
    ("The Grand Budapest Hotel", 2014, "Wes Anderson", ["Comedy", "Adventure"], "The adventures of a legendary hotel concierge."),
    ("Pulp Fiction", 1994, "Quentin Tarantino", ["Crime", "Drama"], "Several stories of Los Angeles criminals intertwine."),
    ("The Shawshank Redemption", 1994, "Frank Darabont", ["Drama", "Crime"], "Two prisoners build a friendship over many years."),
    ("The Lord of the Rings: The Fellowship of the Ring", 2001, "Peter Jackson", ["Fantasy", "Adventure"], "Nine companions set out to destroy a dark ring."),
    ("La La Land", 2016, "Damien Chazelle", ["Romance", "Drama", "Comedy"], "A musician and an actress chase their dreams in LA."),
    ("Whiplash", 2014, "Damien Chazelle", ["Drama"], "A young drummer meets a ruthless music teacher."),
    ("The Irishman", 2019, "Martin Scorsese", ["Crime", "History", "Drama"], "A hitman looks back on his life in the mob."),
    ("Little Women", 2019, "Greta Gerwig", ["Drama", "Romance", "History"], "Four sisters grow up after the American Civil War."),
    ("Se7en", 1995, "David Fincher", ["Crime", "Mystery", "Thriller"], "Two detectives hunt a killer inspired by the seven sins."),
]

# username, first name, email, city, favorite genre, bio
USERS = [
    ("aziz", "Aziz", "aziz@example.com", "Almaty", "Sci-Fi", "Master's student, loves space movies."),
    ("aruzhan", "Aruzhan", "aruzhan@example.com", "Astana", "Drama", "Watches one film every evening."),
    ("dias", "Dias", "dias@example.com", "Almaty", "Action", "Big fan of Nolan."),
    ("madina", "Madina", "madina@example.com", "Shymkent", "Animation", "Ghibli forever."),
    ("timur", "Timur", "timur@example.com", "Karaganda", "Crime", "Collects crime classics."),
    ("dana", "Dana", "dana@example.com", "Almaty", "Romance", "Musicals and romance."),
    ("nurlan", "Nurlan", "nurlan@example.com", "Aktobe", "History", "History teacher."),
    ("aigerim", "Aigerim", "aigerim@example.com", "Astana", "Fantasy", "Reads the book first, then watches."),
    ("yerlan", "Yerlan", "yerlan@example.com", "Pavlodar", "Thriller", "Likes plot twists."),
    ("kamila", "Kamila", "kamila@example.com", "Almaty", "Comedy", "Needs a laugh after work."),
    ("arman", "Arman", "arman@example.com", "Atyrau", "Mystery", "Solves the mystery before the end."),
    ("zarina", "Zarina", "zarina@example.com", "Kostanay", "Adventure", "Travel and adventure films."),
]

# username, movie title, rating, text
REVIEWS = [
    ("aziz", "Interstellar", 10, "The docking scene is unforgettable."),
    ("aziz", "Dune", 9, "Huge scale, amazing sound."),
    ("aziz", "Arrival", 9, "Smart and emotional sci-fi."),
    ("aruzhan", "The Shawshank Redemption", 10, "A story about hope."),
    ("aruzhan", "Little Women", 8, "Warm and beautifully acted."),
    ("dias", "The Dark Knight", 10, "Best villain ever."),
    ("dias", "Inception", 9, "Still thinking about the ending."),
    ("madina", "Spirited Away", 10, "Pure magic."),
    ("madina", "My Neighbor Totoro", 9, "Perfect for a cozy evening."),
    ("timur", "Pulp Fiction", 9, "Great dialogue."),
    ("timur", "The Irishman", 8, "Long, but worth it."),
    ("dana", "La La Land", 9, "City of stars..."),
    ("nurlan", "The Irishman", 7, "Interesting history of the mob."),
    ("aigerim", "The Lord of the Rings: The Fellowship of the Ring", 10, "The book came to life."),
    ("yerlan", "Se7en", 9, "That ending!"),
    ("yerlan", "Parasite", 10, "Did not see the twist coming."),
    ("kamila", "The Grand Budapest Hotel", 9, "Funny and stylish."),
    ("arman", "Se7en", 8, "Dark and clever."),
    ("zarina", "Dune", 8, "Beautiful desert shots."),
    ("zarina", "Whiplash", 9, "Not quite my tempo."),
]

# username, movie title, status, note
WATCHLIST = [
    ("aziz", "Interstellar", "watched", "Rewatch in IMAX"),
    ("aziz", "Parasite", "planned", "Recommended by Yerlan"),
    ("aziz", "Whiplash", "planned", ""),
    ("aziz", "Spirited Away", "watching", "With my sister"),
    ("aruzhan", "La La Land", "planned", ""),
    ("dias", "Dune", "watched", ""),
    ("madina", "Arrival", "planned", "Sci-Fi for a change"),
    ("timur", "Se7en", "watched", ""),
    ("dana", "Little Women", "watching", ""),
    ("nurlan", "The Shawshank Redemption", "planned", ""),
    ("aigerim", "My Neighbor Totoro", "planned", ""),
    ("yerlan", "Inception", "watched", ""),
    ("kamila", "Pulp Fiction", "planned", ""),
    ("arman", "The Dark Knight", "watching", ""),
    ("zarina", "The Lord of the Rings: The Fellowship of the Ring", "planned", "Extended edition"),
]


class Command(BaseCommand):
    help = "Fill the database with demo data (10+ rows in every table)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete demo data first.")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            WatchlistItem.objects.all().delete()
            Review.objects.all().delete()
            Movie.objects.all().delete()
            Director.objects.all().delete()
            Genre.objects.all().delete()
            User.objects.filter(is_superuser=False).delete()
            self._restart_ids()
        elif Movie.objects.exists():
            self.stdout.write("Database already has data, skipping seed (use --reset to reseed).")
            return

        genres = {name: Genre.objects.create(name=name, emoji=emoji) for name, emoji in GENRES}
        directors = {
            name: Director.objects.create(name=name, country=country, birth_year=year)
            for name, country, year in DIRECTORS
        }

        users = {}
        for username, first, email, city, fav, bio in USERS:
            user = User.objects.create_user(
                username=username, email=email, first_name=first, password=DEMO_PASSWORD
            )
            Profile.objects.filter(user=user).update(city=city, favorite_genre=genres[fav], bio=bio)
            users[username] = user

        movies = {}
        owners = list(users.values())
        for i, (title, year, director, genre_names, description) in enumerate(MOVIES):
            movie = Movie.objects.create(
                title=title, year=year, director=directors[director], description=description,
                created_by=owners[i % len(owners)],
            )
            movie.genres.set([genres[g] for g in genre_names])
            movies[title] = movie

        for username, title, rating, text in REVIEWS:
            Review.objects.create(author=users[username], movie=movies[title], rating=rating, text=text)
        for username, title, status, note in WATCHLIST:
            WatchlistItem.objects.create(user=users[username], movie=movies[title], status=status, note=note)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {Genre.objects.count()} genres, {Director.objects.count()} directors, "
            f"{Movie.objects.count()} movies, {User.objects.count()} users/profiles, "
            f"{Review.objects.count()} reviews, {WatchlistItem.objects.count()} watchlist items. "
            f"Demo login: aziz / {DEMO_PASSWORD}"
        ))

    def _restart_ids(self):
        """After --reset, new rows start again from id 1 (PostgreSQL only)."""
        if connection.vendor != "postgresql" or User.objects.exists():
            return
        models = [Genre, Director, Movie, Movie.genres.through, Review, WatchlistItem, User, Profile]
        with connection.cursor() as cursor:
            for model in models:
                cursor.execute(
                    "SELECT setval(pg_get_serial_sequence(%s, 'id'), 1, false)", [model._meta.db_table]
                )
