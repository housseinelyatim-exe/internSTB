import json
import threading
import pika
from app.config import RABBITMQ_HOST, RABBITMQ_USER, RABBITMQ_PASSWORD
from app.store import profiles, projects

def _handle_profile_updated(message: dict):
    profiles[message["internId"]] = message["skills"]
    print(f"[events] ProfileUpdated: {message['internId']} -> {message['skills']}")

def _handle_project_posted(message: dict):
    projects[message["projectId"]] = {
        "title": message["title"],
        "requiredSkills": message["requiredSkills"],
        "departmentId": message["departmentId"],
    }
    print(f"[events] ProjectPosted: {message['projectId']} -> {message['title']}")

HANDLERS = {
    "EventBus.Events:ProfileUpdated": _handle_profile_updated,
    "EventBus.Events:ProjectPosted": _handle_project_posted,
}

def _run():
    credentials = pika.PlainCredentials(RABBITMQ_USER, RABBITMQ_PASSWORD)
    connection = pika.BlockingConnection(
        pika.ConnectionParameters(host=RABBITMQ_HOST, credentials=credentials)
    )
    channel = connection.channel()

    for exchange_name, handler in HANDLERS.items():
        channel.exchange_declare(exchange=exchange_name, exchange_type="fanout", durable=True)
        queue_name = f"recommendation-service.{exchange_name.split(':')[-1]}"
        channel.queue_declare(queue=queue_name, durable=True)
        channel.queue_bind(exchange=exchange_name, queue=queue_name)

        def make_callback(handler):
            def callback(ch, method, properties, body):
                envelope = json.loads(body)
                message = envelope.get("message", envelope)
                handler(message)
                ch.basic_ack(delivery_tag=method.delivery_tag)
            return callback

        channel.basic_consume(queue=queue_name, on_message_callback=make_callback(handler))

    print("[events] Connected — listening for ProfileUpdated and ProjectPosted.")
    channel.start_consuming()

def start_consumer_in_background():
    thread = threading.Thread(target=_run, daemon=True)
    thread.start()