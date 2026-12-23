use std::sync::Arc;

enum Body {
    Static(&'static [u8]),
    Shared(Arc<[u8]>),
    Owned(Vec<u8>),
}

impl Body {
    fn bytes(&self) -> &[u8] {
        todo!("borrow the bytes of each variant")
    }
}

struct Response {
    status: u16,
    body: Body,
}

fn logo_answer(logo: &Arc<[u8]>) -> Response {
    Response { status: 200, body: Body::Owned(logo.to_vec()) }
}

fn main() {
    let logo: Arc<[u8]> = Arc::from(&b"<svg>van</svg>"[..]);
    let answers = [
        logo_answer(&logo),
        Response { status: 404, body: Body::Static(b"no such parcel") },
        Response { status: 200, body: Body::Owned(b"CL-4821 NORTH".to_vec()) },
    ];
    for answer in &answers {
        println!("{} {} bytes", answer.status, answer.body.bytes().len());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lends_every_kind_of_body() {
        assert_eq!(Body::Static(b"gone").bytes(), b"gone");
        assert_eq!(Body::Owned(vec![1, 2]).bytes(), [1, 2]);
        assert_eq!(Body::Shared(Arc::from(&b"logo"[..])).bytes(), b"logo");
    }

    #[test]
    fn answers_with_the_logo() {
        let logo: Arc<[u8]> = Arc::from(&b"logo"[..]);
        let answer = logo_answer(&logo);
        assert_eq!(answer.status, 200);
        assert_eq!(answer.body.bytes(), b"logo");
    }

    #[test]
    fn does_not_copy_the_logo() {
        let logo: Arc<[u8]> = Arc::from(&b"logo"[..]);
        let first = logo_answer(&logo);
        let second = logo_answer(&logo);
        assert_eq!(first.body.bytes().as_ptr(), logo.as_ptr());
        assert_eq!(second.body.bytes().as_ptr(), logo.as_ptr());
        assert_eq!(Arc::strong_count(&logo), 3);
    }
}
