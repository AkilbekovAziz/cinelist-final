"""Fills the movie catalog (genres, directors, movies) so the app is not empty.

    python manage.py seed_data          # only if the catalog is empty
    python manage.py seed_data --reset  # delete the catalog and seed it again

No user accounts are created here: there are no demo logins or passwords.
Users sign up in the app (/register) and then write reviews and build their watchlist.
"""
from django.core.management.base import BaseCommand
from django.db import connection, transaction

from movies.models import Director, Genre, Movie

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

class Command(BaseCommand):
    help = "Fill the movie catalog with starter data (no user accounts)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete the catalog first.")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            Movie.objects.all().delete()  # reviews and watchlist items go with them (CASCADE)
            Director.objects.all().delete()
            Genre.objects.all().delete()
            self._restart_ids()
        elif Movie.objects.exists():
            self.stdout.write("Catalog already has data, skipping seed (use --reset to reseed).")
            return

        genres = {name: Genre.objects.create(name=name, emoji=emoji) for name, emoji in GENRES}
        directors = {
            name: Director.objects.create(name=name, country=country, birth_year=year)
            for name, country, year in DIRECTORS
        }
        for title, year, director, genre_names, description in MOVIES:
            # created_by=None: catalog movies belong to nobody, any logged-in user may edit them.
            movie = Movie.objects.create(
                title=title, year=year, director=directors[director], description=description
            )
            movie.genres.set([genres[g] for g in genre_names])

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {Genre.objects.count()} genres, {Director.objects.count()} directors, "
            f"{Movie.objects.count()} movies. Create your account at /register."
        ))

    def _restart_ids(self):
        """After --reset, new rows start again from id 1 (PostgreSQL only)."""
        if connection.vendor != "postgresql":
            return
        models = [Genre, Director, Movie, Movie.genres.through]
        with connection.cursor() as cursor:
            for model in models:
                cursor.execute(
                    "SELECT setval(pg_get_serial_sequence(%s, 'id'), 1, false)", [model._meta.db_table]
                )
