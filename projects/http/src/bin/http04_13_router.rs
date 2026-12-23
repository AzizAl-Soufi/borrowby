#[derive(Debug, Clone, Copy, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
}

impl Method {
    fn name(self) -> &'static str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
        }
    }
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

fn route(routes: &[(Method, &str)], method: Method, path: &str) -> Result<usize, Response> {
    todo!()
}

fn main() {
    let routes = [(Method::Get, "/parcels/CL-4821"), (Method::Post, "/scans"), (Method::Put, "/vans/3"), (Method::Delete, "/vans/3")];
    for (method, path) in [(Method::Head, "/parcels/CL-4821"), (Method::Get, "/vans/3")] {
        match route(&routes, method, path) {
            Ok(index) => println!("route {index}"),
            Err(response) => println!("{} {:?}", response.status, response.headers),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ROUTES: &[(Method, &str)] = &[
        (Method::Get, "/parcels/CL-4821"),
        (Method::Post, "/scans"),
        (Method::Get, "/vans/3"),
        (Method::Delete, "/vans/3"),
        (Method::Delete, "/vans/3"),
        (Method::Get, "/logo"),
        (Method::Head, "/logo"),
        (Method::Put, "/notes"),
        (Method::Get, "/notes"),
        (Method::Post, "/notes"),
    ];

    fn found(method: Method, path: &str) -> Option<usize> {
        route(ROUTES, method, path).ok()
    }

    fn refused(method: Method, path: &str) -> (u16, Vec<(String, String)>) {
        let response = route(ROUTES, method, path).expect_err("no route expected");
        (response.status, response.headers)
    }

    fn allow(value: &str) -> (u16, Vec<(String, String)>) {
        (405, vec![("Allow".to_string(), value.to_string())])
    }

    #[test]
    fn matches_method_and_path() {
        assert_eq!(found(Method::Post, "/scans"), Some(1));
        assert_eq!(found(Method::Delete, "/vans/3"), Some(3));
        assert_eq!(found(Method::Post, "/notes"), Some(9));
    }

    #[test]
    fn does_not_know_other_paths() {
        for path in ["/vans", "/vans/3/", "/SCANS", "/"] {
            assert_eq!(refused(Method::Get, path), (404, Vec::new()), "{path}");
        }
    }

    #[test]
    fn head_falls_back_to_get() {
        assert_eq!(found(Method::Head, "/parcels/CL-4821"), Some(0));
        assert_eq!(found(Method::Head, "/vans/3"), Some(2));
    }

    #[test]
    fn its_own_head_route_wins() {
        assert_eq!(found(Method::Head, "/logo"), Some(6));
    }

    #[test]
    fn lists_each_method_once() {
        assert_eq!(refused(Method::Put, "/vans/3"), allow("GET, HEAD, DELETE"));
    }

    #[test]
    fn does_not_add_head_twice() {
        assert_eq!(refused(Method::Post, "/logo"), allow("GET, HEAD"));
    }

    #[test]
    fn puts_head_after_get() {
        assert_eq!(refused(Method::Delete, "/notes"), allow("PUT, GET, HEAD, POST"));
    }

    #[test]
    fn head_needs_a_get_to_fall_back_on() {
        assert_eq!(refused(Method::Head, "/scans"), allow("POST"));
    }
}
