trait Staff {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

trait Public {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

struct Parcel {
    code: String,
    shelf: u32,
}

impl Staff for Parcel {
    fn title() -> &'static str {
        "Depot"
    }

    fn line(&self) -> String {
        format!("{} on shelf {}", self.code, self.shelf)
    }
}

impl Public for Parcel {
    fn title() -> &'static str {
        "Tracking"
    }

    fn line(&self) -> String {
        format!("{} is at the depot", self.code)
    }
}

fn public_page(p: &Parcel) -> String {
    format!("{}: {}", Parcel::title(), p.line())
}

fn main() {
    let p = Parcel { code: String::from("CL-4821"), shelf: 3 };
    println!("{}", public_page(&p));
    println!("{}, {}", <Parcel as Staff>::title(), Staff::line(&p));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_the_public_view() {
        let p = Parcel { code: String::from("CL-9"), shelf: 12 };
        assert_eq!(public_page(&p), "Tracking: CL-9 is at the depot");
    }

    #[test]
    fn keeps_both_views() {
        let p = Parcel { code: String::from("CL-9"), shelf: 12 };
        assert_eq!(Staff::line(&p), "CL-9 on shelf 12");
        assert_eq!(<Parcel as Staff>::title(), "Depot");
    }
}
