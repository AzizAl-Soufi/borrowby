use std::marker::PhantomData;

struct NoUrl;
struct HasUrl;

struct Builder<S> {
    url: String,
    method: String,
    headers: Vec<String>,
    state: PhantomData<S>,
}

impl Builder<NoUrl> {
    fn new() -> Self {
        Builder { url: String::new(), method: "GET".into(), headers: Vec::new(), state: PhantomData }
    }

    fn url(self, url: &str) -> Builder<HasUrl> {
        Builder { url: url.into(), method: "GET".into(), headers: Vec::new(), state: PhantomData }
    }
}

impl<S> Builder<S> {
    fn method(self, method: &str) -> Self {
        self
    }

    fn header(self, name: &str, value: &str) -> Self {
        self
    }
}

impl Builder<HasUrl> {
    fn build(self) -> String {
        format!("{} {}", self.method, self.url)
    }
}

fn main() {
    let req = Builder::new().method("GET").header("accept", "json").url("/home").build();
    println!("{req}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn get_is_the_default() {
        assert_eq!(Builder::new().url("/a").build(), "GET /a");
    }

    #[test]
    fn settings_before_the_url_are_kept() {
        let r = Builder::new().method("PUT").header("x", "1").url("/a").build();
        assert_eq!(r, "PUT /a\nx: 1");
    }

    #[test]
    fn headers_keep_their_order() {
        let r = Builder::new().url("/a").header("x", "1").header("y", "2").build();
        assert_eq!(r, "GET /a\nx: 1\ny: 2");
    }

    #[test]
    fn method_can_be_set_after_the_url() {
        let r = Builder::new().url("/a").method("POST").build();
        assert_eq!(r, "POST /a");
    }
}
