macro_rules! vans {
    ($name:ident { $($variant:ident => $cap:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy)]
        enum $name {
            $($variant),*
        }
    };
}

vans!(Van { Small => 40, Large => 120 });

fn main() {
    println!("{} {}", Van::Small.capacity(), Van::Large.capacity());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_variant_has_its_capacity() {
        assert_eq!(Van::Small.capacity(), 40);
        assert_eq!(Van::Large.capacity(), 120);
    }

    vans!(Bike { Cargo => 8 });

    #[test]
    fn works_for_another_list() {
        assert_eq!(Bike::Cargo.capacity(), 8);
    }
}
