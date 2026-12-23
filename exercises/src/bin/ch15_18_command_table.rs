macro_rules! commands {
    ($enum_name:ident { $($variant:ident => $text:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $enum_name {
            $($variant),*
        }

        // add an impl with ALL, name and parse
    };
}

commands!(Command {
    Get => "get",
    Set => "set",
    Delete => "del",
});

fn main() {
    println!("{:?} {}", Command::parse("del"), Command::Get.name());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_known_words() {
        assert_eq!(Command::parse("set"), Some(Command::Set));
        assert_eq!(Command::parse("delete"), None);
        assert_eq!(Command::parse(""), None);
    }

    #[test]
    fn names_round_trip() {
        for &c in Command::ALL {
            assert_eq!(Command::parse(c.name()), Some(c));
        }
    }

    #[test]
    fn all_is_complete_and_ordered() {
        assert_eq!(Command::ALL, &[Command::Get, Command::Set, Command::Delete]);
    }

    commands!(Other { On => "on", });

    #[test]
    fn works_for_a_second_enum() {
        assert_eq!(Other::parse("on"), Some(Other::On));
    }
}
