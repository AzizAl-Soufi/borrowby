use std::collections::HashMap;
use std::sync::mpsc::{channel, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

enum Request {
    Set(String, String),
    Get(String),
}

enum Message {
    Work(Request, Sender<Option<String>>),
    Stop,
}

#[derive(Clone)]
struct Client(Sender<Message>);

impl Client {
    fn call(&self, request: Request) -> Option<String> {
        let (reply, answer) = channel();
        self.0.send(Message::Work(request, reply)).ok()?;
        answer.recv().ok()?
    }
}

struct Server {
    sender: Sender<Message>,
    workers: Vec<JoinHandle<()>>,
}

impl Server {
    fn start(n: usize) -> Self {
        let (sender, receiver) = channel::<Message>();
        // share the receiver and a store, then spawn n workers
        Server { sender, workers: Vec::new() }
    }

    fn client(&self) -> Client {
        Client(self.sender.clone())
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        // one Stop for each worker, then join
    }
}

fn main() {
    let server = Server::start(3);
    let client = server.client();
    client.call(Request::Set("lang".into(), "Rust".into()));
    println!("{:?}", client.call(Request::Get("lang".into())));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serves_many_callers() {
        let server = Server::start(3);
        thread::scope(|s| {
            for i in 0..4 {
                let c = server.client();
                s.spawn(move || {
                    for j in 0..50 {
                        let key = format!("{i}-{j}");
                        assert_eq!(c.call(Request::Set(key.clone(), j.to_string())), None);
                        assert_eq!(c.call(Request::Get(key)), Some(j.to_string()));
                    }
                });
            }
        });
    }

    #[test]
    fn starts_the_workers_it_was_asked_for() {
        assert_eq!(Server::start(3).workers.len(), 3);
    }

    #[test]
    fn shuts_down_while_a_client_lives() {
        let server = Server::start(2);
        let client = server.client();
        drop(server);
        assert_eq!(client.call(Request::Get("x".into())), None);
    }
}
