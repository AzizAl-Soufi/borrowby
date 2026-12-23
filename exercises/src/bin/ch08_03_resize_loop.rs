fn requeue(queue: &mut Vec<u32>) {
    for job in queue.iter() {
        queue.push(job + 100);
    }
}

fn main() {
    let mut queue = vec![1, 2];
    requeue(&mut queue);
    println!("{queue:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_one_retry_per_job() {
        let mut q = vec![1, 2];
        requeue(&mut q);
        assert_eq!(q, vec![1, 2, 101, 102]);
    }

    #[test]
    fn empty_queue_stays_empty() {
        let mut q = Vec::new();
        requeue(&mut q);
        assert!(q.is_empty());
    }
}
