from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from api import jobs


class Command(BaseCommand):
    help = "Run an RQ worker that processes OCR/extraction and export jobs from Redis."

    def add_arguments(self, parser):
        parser.add_argument('--burst', action='store_true', help="Exit once the queue is empty.")
        parser.add_argument('--no-recover', action='store_true', help="Skip re-queueing documents stuck from a crash.")

    def handle(self, *args, **options):
        if not jobs.queue_enabled():
            raise CommandError('REDIS_URL is not set; there is no queue to consume.')
        from rq import Worker
        conn = jobs.get_redis()
        if not options['no_recover']:
            recovered = jobs.recover_stuck_documents()
            if recovered:
                self.stdout.write(f'Re-queued {recovered} stuck document(s).')
        queue = jobs.get_queue()
        self.stdout.write(f'Worker listening on "{settings.RQ_QUEUE_NAME}"...')
        Worker([queue], connection=conn).work(burst=options['burst'], with_scheduler=False)
