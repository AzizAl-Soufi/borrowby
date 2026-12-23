trait Channel {
    fn send(&self, msg: &str) -> String;
}

struct Email(String);
struct Sms;

impl Channel for Email {
    fn send(&self, msg: &str) -> String {
        String::new()
    }
}

impl Channel for Sms {
    fn send(&self, msg: &str) -> String {
        String::new()
    }
}

fn broadcast(channels: &[Box<dyn Channel>], msg: &str) -> Vec<String> {
    Vec::new()
}

fn main() {
    let channels: Vec<Box<dyn Channel>> = vec![Box::new(Email("a@b.c".into())), Box::new(Sms)];
    for line in broadcast(&channels, "parcel delivered") {
        println!("{line}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn email_has_full_text() {
        let e = Email(String::from("x@y.z"));
        assert_eq!(e.send("a long message"), "email to x@y.z: a long message");
    }

    #[test]
    fn sms_is_cut_by_characters() {
        assert_eq!(Sms.send("hi"), "sms: hi");
        assert_eq!(Sms.send("ééééééééééé"), "sms: éééééééééé");
    }

    #[test]
    fn broadcasts_in_order() {
        let list: Vec<Box<dyn Channel>> = vec![Box::new(Sms), Box::new(Email("a".into()))];
        assert_eq!(broadcast(&list, "go"), vec!["sms: go", "email to a: go"]);
    }
}
