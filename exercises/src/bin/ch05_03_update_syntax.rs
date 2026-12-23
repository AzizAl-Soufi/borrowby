struct Parcel {
    code: String,
    city: String,
    express: bool,
}

fn redirect(p: Parcel, city: String) -> Parcel {
    p
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), city: String::from("Lund"), express: false };
    let p = redirect(p, String::from("Umea"));
    println!("{} {} {}", p.code, p.city, p.express);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redirects() {
        let p = Parcel { code: String::from("CL-9"), city: String::from("A"), express: false };
        let p = redirect(p, String::from("B"));
        assert_eq!(p.code, "CL-9");
        assert_eq!(p.city, "B");
        assert!(p.express);
    }
}
