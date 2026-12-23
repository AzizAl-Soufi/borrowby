/// # Safety
/// i must be less than v.len().
unsafe fn read_byte(v: &[u8], i: usize) -> u8 {
    // SAFETY: the caller promises that i is in bounds.
    unsafe { *v.get_unchecked(i) }
}

fn middle(v: &[u8]) -> Option<u8> {
    None
}

fn main() {
    println!("{:?}", middle(b"LOC-7"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_the_middle() {
        assert_eq!(middle(b"abc"), Some(b'b'));
        assert_eq!(middle(b"abcd"), Some(b'c'));
        assert_eq!(middle(b"z"), Some(b'z'));
    }

    #[test]
    fn empty_has_no_middle() {
        assert_eq!(middle(b""), None);
    }
}
