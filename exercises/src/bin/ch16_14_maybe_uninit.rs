use std::mem::MaybeUninit;

fn slots<T, const N: usize>() -> [MaybeUninit<T>; N] {
    [MaybeUninit::uninit(); N]
}

fn main() {
    let s = slots::<String, 3>();
    println!("{}", s.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn makes_usable_slots() {
        let mut s = slots::<String, 2>();
        s[1].write("CL-1".to_string());
        // SAFETY: slot 1 was written on the line above and is read once.
        let v = unsafe { s[1].assume_init_read() };
        assert_eq!(v, "CL-1");
    }

    #[test]
    fn makes_the_asked_number() {
        assert_eq!(slots::<Vec<u8>, 5>().len(), 5);
    }
}
