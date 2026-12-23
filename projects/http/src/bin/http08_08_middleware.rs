use std::sync::atomic::{AtomicU64, Ordering};

struct Target { path: String }
struct Request { target: Target }
struct Response { status: u16, headers: Vec<(String, String)> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F: Fn(&Request, &[u8]) -> Response + Send + Sync> Handler for F {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

struct NoStore<H> { inner: H }

impl<H: Handler> Handler for NoStore<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self.inner.handle(request, body).header("Cache-Control", "no-store")
    }
}

struct WithRequestId<H> { inner: H, next: AtomicU64 }

impl<H> WithRequestId<H> {
    fn new(inner: H) -> WithRequestId<H> {
        WithRequestId { inner, next: AtomicU64::new(1) }
    }
}

impl<H: Handler> Handler for WithRequestId<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        // Number the request and ask the inner handler.
        let _ = (&self.inner, &self.next, Ordering::Relaxed, request, body);
        todo!()
    }
}

fn main() {
    let found = |request: &Request, _: &[u8]| {
        Response::new(if request.target.path == "/scans" { 201 } else { 404 })
    };
    let server = WithRequestId::new(NoStore { inner: found });
    let request = Request { target: Target { path: "/scans".to_string() } };
    for _ in 0..2 {
        let response = server.handle(&request, b"");
        println!("{} {:?}", response.status, response.headers);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn echo(request: &Request, body: &[u8]) -> Response {
        Response::new(200)
            .header("X-Path", &request.target.path)
            .header("X-Length", &body.len().to_string())
    }

    fn call<H: Handler>(server: &H) -> Response {
        let request = Request { target: Target { path: "/scans".to_string() } };
        server.handle(&request, b"abc")
    }

    fn id(response: &Response) -> u64 {
        let (name, value) = response.headers.last().expect("no headers");
        assert_eq!(name, "X-Request-Id");
        value.parse().unwrap()
    }

    #[test]
    fn passes_the_request_on() {
        let response = call(&WithRequestId::new(echo));
        assert_eq!(response.status, 200);
        assert_eq!(response.headers[0].1, "/scans");
        assert_eq!(response.headers[1].1, "3");
        assert_eq!(response.headers.len(), 3);
    }

    #[test]
    fn numbers_requests_from_one() {
        let server = WithRequestId::new(echo);
        assert_eq!([id(&call(&server)), id(&call(&server)), id(&call(&server))], [1, 2, 3]);
    }

    #[test]
    fn wraps_another_wrapper() {
        let server = WithRequestId::new(NoStore { inner: echo });
        let response = call(&server);
        assert_eq!(response.headers[2].0, "Cache-Control");
        assert_eq!(id(&response), 1);
    }

    #[test]
    fn threads_get_different_numbers() {
        let server = WithRequestId::new(echo);
        let mut ids: Vec<u64> = std::thread::scope(|scope| {
            let workers: Vec<_> = (0..4)
                .map(|_| scope.spawn(|| (0..50).map(|_| id(&call(&server))).collect::<Vec<_>>()))
                .collect();
            workers.into_iter().flat_map(|worker| worker.join().unwrap()).collect()
        });
        ids.sort();
        assert_eq!(ids, (1..=200).collect::<Vec<_>>());
    }
}
