fn vans_in_yard() -> u32 {
    let vans = 1;
    vans = vans + 1;
    vans = vans + 1;
    vans
}

fn main() {
    println!("{}", vans_in_yard());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_three_vans() {
        assert_eq!(vans_in_yard(), 3);
    }
}
