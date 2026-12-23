fn bump(count: &mut u32) -> u32 {
    let p: *mut u32 = count;
    *p += 1;
    *p
}

fn main() {
    let mut scans = 4;
    println!("{}", bump(&mut scans));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one_and_returns_it() {
        let mut scans = 4;
        assert_eq!(bump(&mut scans), 5);
        assert_eq!(bump(&mut scans), 6);
        assert_eq!(scans, 6);
    }
}
